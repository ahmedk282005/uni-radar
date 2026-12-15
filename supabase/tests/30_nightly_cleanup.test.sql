-- Nightly clean-up and retired features (#358): the nightly job deletes wrong codes older than a
-- day and earlier days' moods (and nothing newer), nobody can run it from the app, and study
-- spaces (#222) and the Mensa call (#285) are gone from the server and from "Download my data".
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local', '{"display_name":"A"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local', '{"display_name":"B"}');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- ---------------------------------------------------------------- Retired features are gone
select hasnt_function('public', 'report_study_space', 'study spaces: no reporting');
select hasnt_function('public', 'study_space_reports', 'study spaces: no reading');
select hasnt_table('private', 'space_reports', 'study spaces: no reports table');
select hasnt_table('private', 'space_report_log', 'study spaces: no log table');
select hasnt_function('public', 'set_my_mensa_call', 'Mensa call: no setting');
select hasnt_function('public', 'mensa_calls_today', 'Mensa call: no reading');
select hasnt_table('private', 'mensa_calls', 'Mensa call: no table');
select hasnt_function('private', 'mensa_call_slots', 'Mensa call: no list of times');
select is((select count(*)::integer from cron.job
  where jobname in ('delete-old-space-reports', 'delete-old-space-report-log')), 0,
  'the study-space clean-up jobs are gone');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select ok(not (public.export_my_data() ? 'study_space_reports'), 'the export no longer lists study spaces');
select ok(not (public.export_my_data() ? 'mensa_call_today'), 'the export no longer lists the Mensa call');
select ok(public.export_my_data() ?& array['campus_mood_today', 'failed_invite_code_attempts', 'terms_accepted'],
  'the rest of the export is unchanged');
reset role;

-- ---------------------------------------------------------------- The nightly job
select is((select schedule from cron.job where jobname = 'delete-overdue-records'), '45 3 * * *',
  'the clean-up runs every night');
select ok(not has_function_privilege('authenticated', 'private.delete_overdue_records()', 'execute'),
  'signed-in people cannot run it');
select ok(not has_function_privilege('anon', 'private.delete_overdue_records()', 'execute'),
  'signed-out visitors cannot run it');

-- a typed two wrong codes two days ago and one an hour ago; b typed one 23 hours ago.
insert into private.invite_code_failures (user_id, failed_at) values
  ('00000000-0000-0000-0000-00000000000a', now() - interval '2 days'),
  ('00000000-0000-0000-0000-00000000000a', now() - interval '2 days'),
  ('00000000-0000-0000-0000-00000000000a', now() - interval '1 hour'),
  ('00000000-0000-0000-0000-00000000000b', now() - interval '23 hours');
-- a's mood is from yesterday, b's from today.
insert into private.day_moods (user_id, mood, day) values
  ('00000000-0000-0000-0000-00000000000a', '☕', private.berlin_today() - 1),
  ('00000000-0000-0000-0000-00000000000b', '📚', private.berlin_today());

-- Run exactly what the scheduler runs.
do $$ begin execute (select command from cron.job where jobname = 'delete-overdue-records'); end $$;

select is((select count(*)::integer from private.invite_code_failures where failed_at < now() - interval '1 day'), 0,
  'wrong codes older than a day are deleted');
select is((select count(*)::integer from private.invite_code_failures), 2,
  'wrong codes from the last day stay (the hourly limit still works)');
select ok(not exists (select 1 from private.day_moods where user_id = '00000000-0000-0000-0000-00000000000a'),
  'yesterday''s mood is deleted');
select ok(exists (select 1 from private.day_moods where user_id = '00000000-0000-0000-0000-00000000000b'),
  'today''s mood stays');

-- The export shows what is left: a's recent wrong code, no mood for a.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(jsonb_array_length(public.export_my_data() -> 'failed_invite_code_attempts'), 1,
  'the export shows only the wrong code from the last day');

select * from finish();
rollback;
