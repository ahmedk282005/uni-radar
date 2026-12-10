-- Reports and blocks (#173): who may report whom, that the app can't read reports, the email
-- claim, and what a block changes. alice and bob share a group; carol is a stranger to both;
-- dave is alice's friend (no shared group).
begin;
create extension if not exists pgtap with schema extensions;
select plan(33);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@test.local', '{"display_name":"Alice"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@test.local',   '{"display_name":"Bob"}'),
  ('00000000-0000-0000-0000-00000000000c', 'carol@test.local', '{"display_name":"Carol"}'),
  ('00000000-0000-0000-0000-00000000000d', 'dave@test.local',  '{"display_name":"Dave"}');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

create temp table t_codes (user_id uuid, code text) on commit drop;
grant select, insert on t_codes to authenticated;
create function pg_temp.save_my_code() returns void language sql as $$
  insert into t_codes values ((select auth.uid()), public.my_friend_code());
$$;
grant execute on function pg_temp.save_my_code() to authenticated;
create function pg_temp.code(uid uuid) returns text language sql as $$
  select code from t_codes where user_id = uid;
$$;
grant execute on function pg_temp.code(uuid) to authenticated;

-- alice + bob in a group, bob posts a plan; alice and dave are friends.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
create temp table t_group on commit drop as select * from public.create_group('Lerngruppe');
grant select on t_group to authenticated, service_role;
select pg_temp.save_my_code();
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.join_group((select invite_code from t_group));
create temp table t_plan on commit drop as
  select public.create_plan((select id from t_group), 'Mensa', now() + interval '20 minutes') as id;
grant select on t_plan to authenticated;
select pg_temp.save_my_code();
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select pg_temp.save_my_code();
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select pg_temp.save_my_code();
select public.send_friend_request(pg_temp.code('00000000-0000-0000-0000-00000000000a'));
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.answer_friend_request('00000000-0000-0000-0000-00000000000d', true);

-- Privileges.
reset role;
select ok(not has_table_privilege('authenticated', 'private.reports', 'select'), 'the app cannot read reports');
select ok(not has_table_privilege('authenticated', 'private.blocks', 'select'), 'the app cannot read blocks');
select ok(not has_function_privilege('anon', 'public.report_person(uuid, text, text)', 'execute'), 'anon cannot report');
select ok(not has_function_privilege('anon', 'public.block_person(uuid)', 'execute'), 'anon cannot block');
select ok(not has_function_privilege('authenticated', 'public.claim_report_email(bigint, uuid)', 'execute'),
  'only Edge Functions claim report emails');
select ok(not has_function_privilege('authenticated', 'private.delete_old_reports()', 'execute'), 'the app cannot delete reports');

-- Reporting.
select pg_temp.act_as(null);
select throws_ok($$select public.report_person('00000000-0000-0000-0000-00000000000b', 'spam')$$, '42501', null,
  'signed out: no report');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
update public.presence set status = 'at_uni' where user_id = '00000000-0000-0000-0000-00000000000b';
update public.presence set note = 'rude note' where user_id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
create temp table t_report on commit drop as
  select public.report_person('00000000-0000-0000-0000-00000000000b', 'offensive', '  his note  ') as id;
grant select on t_report to service_role;
select ok((select id from t_report) is not null, 'alice reports bob from her group');
select throws_ok($$select public.report_person('00000000-0000-0000-0000-00000000000c', 'spam')$$, '42501', null,
  'a stranger cannot be reported (Everyone is anonymous)');
select throws_ok($$select public.report_person('00000000-0000-0000-0000-00000000000a', 'spam')$$, '42501', null,
  'not yourself');
select throws_ok($$select public.report_person('00000000-0000-0000-0000-00000000000b', 'boring')$$, '22023', null,
  'only known reasons');
select lives_ok($$select public.report_plan((select id from t_plan), 'spam')$$, 'alice reports bob''s plan');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select throws_ok($$select public.report_plan((select id from t_plan), 'spam')$$, '42501', null,
  'carol cannot report a plan of a group she isn''t in');
-- A friend request alone is enough to report someone (requests can be harassment too).
select public.send_friend_request(pg_temp.code('00000000-0000-0000-0000-00000000000b'));
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select lives_ok($$select public.report_person('00000000-0000-0000-0000-00000000000c', 'harassment')$$,
  'bob reports carol, who sent him a request');

reset role;
select is((select shown_text from private.reports where id = (select id from t_report)), 'Bob · rude note',
  'the report keeps the name and note as they were shown');
select is((select details from private.reports where id = (select id from t_report)), 'his note', 'details trimmed');

-- Limit: 10 a day.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.report_person('00000000-0000-0000-0000-00000000000d', 'other') from generate_series(1, 8);
select throws_ok($$select public.report_person('00000000-0000-0000-0000-00000000000d', 'other')$$, 'UR429', null,
  'at most 10 reports a day');

-- Email claim.
set local role service_role;
select is((select count(*)::int from public.claim_report_email((select id from t_report), '00000000-0000-0000-0000-00000000000c')),
  0, 'only the reporter can have it emailed');
select is((select kind || '|' || reason from public.claim_report_email((select id from t_report), '00000000-0000-0000-0000-00000000000a')),
  'person|offensive', 'the reporter claims it once');
select is((select count(*)::int from public.claim_report_email((select id from t_report), '00000000-0000-0000-0000-00000000000a')),
  0, 'and never twice');

-- Old reports go after 90 days.
reset role;
update private.reports set created_at = now() - interval '91 days' where id = (select id from t_report);
select private.delete_old_reports();
select is((select count(*)::int from private.reports where id = (select id from t_report)), 0, 'deleted after 90 days');

-- Blocking: alice blocks dave (friend) and bob (shared group).
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.block_person('00000000-0000-0000-0000-00000000000d');
select is((select count(*)::int from public.my_friends()), 0, 'blocking ends the friendship');
select throws_ok($$select public.block_person('00000000-0000-0000-0000-00000000000a')$$, 'P0002', null, 'not yourself');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select is((select status from public.send_friend_request(pg_temp.code('00000000-0000-0000-0000-00000000000a'))),
  'pending', 'dave sees "Request sent" as always');
select is((select count(*)::int from public.my_friend_requests()), 0, 'but nothing is stored');
select is((select count(*)::int from public.profiles where id = '00000000-0000-0000-0000-00000000000a'), 0,
  'dave no longer sees alice');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.my_friend_requests()), 0, 'alice gets no request from dave');
select public.block_person('00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.profiles where id = '00000000-0000-0000-0000-00000000000b'), 1,
  'a shared group still shows bob');
select is((select count(*)::int from public.arrival_alert_blocks where blocked_id = '00000000-0000-0000-0000-00000000000b'), 1,
  'bob can no longer follow alice''s arrivals');

update public.presence set status = 'at_uni' where user_id = '00000000-0000-0000-0000-00000000000a';
set local role service_role;
select is((select result from public.claim_ping('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000a')),
  'not_here', 'bob''s ping looks like alice isn''t at uni');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is((select string_agg(display_name, ',' order by display_name) from public.my_blocked_people()), 'Bob,Dave',
  'alice sees whom she blocked');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.my_blocked_people()), 0, 'bob doesn''t see that he is blocked');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.unblock_person('00000000-0000-0000-0000-00000000000d');
select is((select string_agg(display_name, ',') from public.my_blocked_people()), 'Bob', 'unblocking works');

select * from finish();
rollback;
