-- Study spaces live (#222): who may report, how often, what readers get back, and that nobody can
-- find out who reported. alice is at uni, bob isn't, carol is in ghost mode.
begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@test.local', '{"display_name":"Alice"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@test.local',   '{"display_name":"Bob"}'),
  ('00000000-0000-0000-0000-00000000000c', 'carol@test.local', '{"display_name":"Carol"}');

update public.presence set status = 'at_uni' where user_id = '00000000-0000-0000-0000-00000000000a';
update public.presence set status = 'hidden' where user_id = '00000000-0000-0000-0000-00000000000c';

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- Nothing for signed-out visitors, and no direct access to the tables.
select ok(not has_function_privilege('anon', 'public.report_study_space(text, text)', 'execute'),
  'signed-out visitors cannot report');
select ok(not has_function_privilege('anon', 'public.study_space_reports()', 'execute'),
  'signed-out visitors cannot read reports');
select ok(not has_table_privilege('authenticated', 'private.space_reports', 'select'),
  'signed-in people cannot read the reports table directly');
select ok(not has_table_privilege('authenticated', 'private.space_report_log', 'select'),
  'signed-in people cannot read who reported');
select hasnt_column('private', 'space_reports', 'user_id', 'a report stores no user id');

-- Who may report.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is(public.report_study_space('q-group-rooms', 'few'), 'not_at_uni', 'only people at uni can report');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is(public.report_study_space('q-group-rooms', 'few'), 'not_at_uni', 'ghost mode cannot report');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select throws_ok($$ select public.report_study_space('Q group rooms; drop', 'few') $$, '22023', null,
  'a room id must look like one');
select throws_ok($$ select public.report_study_space('q-group-rooms', 'empty') $$, '22023', null,
  'only the three answers the app offers');
select is(public.report_study_space('q-group-rooms', 'few'), 'ok', 'someone at uni can report');
select is(public.report_study_space('q-group-rooms', 'full'), 'too_soon', 'one report per room every 10 minutes');
select is(public.report_study_space('a-lounge', 'lots'), 'ok', 'another room right away is fine');

-- What everyone signed in reads: room, answer and the minute, newest first.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select set_eq($$ select room, level from public.study_space_reports() $$,
  $$ values ('q-group-rooms', 'few'), ('a-lounge', 'lots') $$,
  'everyone signed in sees the reports, also people who are not at uni');
select is((select count(*) from public.study_space_reports() where extract(second from reported_at) <> 0), 0::bigint,
  'report times are rounded down to the minute');
reset role;
select is(
  (select array_agg(column_name::text order by column_name::text) from information_schema.columns
   where table_schema = 'private' and table_name = 'space_reports'),
  array['level', 'reported_at', 'room'],
  'a report is only room, answer and time');

-- Stale "at uni" (no refresh for 12 hours) counts as not there, like on the radar.
reset role;
alter table public.presence disable trigger user;
update public.presence set updated_at = now() - interval '13 hours' where user_id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(public.report_study_space('b-first-floor', 'full'), 'not_at_uni', 'a stale "at uni" cannot report');
reset role;
update public.presence set updated_at = now() where user_id = '00000000-0000-0000-0000-00000000000a';
alter table public.presence enable trigger user;

-- 11 minutes later the same room works again.
update private.space_report_log set reported_at = now() - interval '11 minutes';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(public.report_study_space('q-group-rooms', 'full'), 'ok', 'after 10 minutes the same room again');

-- At most 6 an hour: alice has 3; three more (backdated past the 10-minute rule) fill it up.
reset role;
insert into private.space_report_log (user_id, room, reported_at)
select '00000000-0000-0000-0000-00000000000a', 'library-reading-rooms', now() - interval '20 minutes'
from generate_series(1, 3);
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(public.report_study_space('a-multipurpose', 'lots'), 'too_many', 'at most 6 reports an hour');

-- Old reports disappear for readers right away, even before the clean-up job runs.
reset role;
update private.space_reports set reported_at = now() - interval '46 minutes' where room = 'a-lounge';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is((select count(*) from public.study_space_reports() where room = 'a-lounge'), 0::bigint,
  'reports older than 45 minutes are not shown');

-- "Download my data" shows when you reported (from the log), never someone else's.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(jsonb_array_length(public.export_my_data() -> 'study_space_reports'), 6,
  'your export lists your reports of the last hour');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is(jsonb_array_length(public.export_my_data() -> 'study_space_reports'), 0,
  'and nobody else''s');

-- Clean-up jobs exist, so no history builds up.
reset role;
select is((select count(*) from cron.job where jobname in ('delete-old-space-reports', 'delete-old-space-report-log')),
  2::bigint, 'reports and the log are deleted on a schedule');

select * from finish();
rollback;
