-- Friend request notifications (#99): who may trigger one, and how often.
-- alice asks bob. carol is a stranger to both. dave asks alice, erin is only there for the
-- hourly limit (with ten made-up people she "asked" before).
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@test.local', '{"display_name":"Alice"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@test.local',   '{"display_name":"Bob"}'),
  ('00000000-0000-0000-0000-00000000000c', 'carol@test.local', '{"display_name":"Carol"}'),
  ('00000000-0000-0000-0000-00000000000d', 'dave@test.local',  '{"display_name":"Dave"}'),
  ('00000000-0000-0000-0000-00000000000e', 'erin@test.local',  '{"display_name":"Erin"}');
insert into auth.users (id, email, raw_user_meta_data)
select ('00000000-0000-0000-0001-' || lpad(i::text, 12, '0'))::uuid, 'person' || i || '@test.local',
  json_build_object('display_name', 'Person ' || i)
from generate_series(1, 10) as i;

-- Everyone's friend code, as they see it in the app (the tests can't read private tables while
-- acting as someone).
create temp table t_codes (user_id uuid primary key, code text) on commit drop;
grant select, insert on t_codes to authenticated, service_role;

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

create function pg_temp.code(uid uuid) returns text language sql as $$
  select code from t_codes where user_id = uid;
$$;

create function pg_temp.save_my_code() returns void language sql as $$
  insert into t_codes values ((select auth.uid()), public.my_friend_code());
$$;

-- How many rows a claim returns: 1 = a notification goes out, 0 = nobody is notified.
create function pg_temp.claims(sender uuid, recipient uuid) returns integer language sql as $$
  select count(*)::int from public.claim_friend_request_notification(sender, recipient);
$$;
grant execute on function pg_temp.claims(uuid, uuid) to service_role;

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.save_my_code();
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.save_my_code();
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select pg_temp.save_my_code();


-- Who may call it.
reset role;
select ok(not has_function_privilege('authenticated', 'public.claim_friend_request_notification(uuid, uuid)', 'execute'),
  'the app cannot call it (only Edge Functions can)');
select ok(not has_function_privilege('anon', 'public.claim_friend_request_notification(uuid, uuid)', 'execute'),
  'anon cannot call it');
select ok(not has_table_privilege('authenticated', 'private.friend_request_notifications', 'select'),
  'signed-in users cannot read who was notified');


-- alice asks bob.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.send_friend_request(pg_temp.code('00000000-0000-0000-0000-00000000000b'));

reset role;
set local role service_role;
select is(pg_temp.claims('00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000b'), 0,
  'without a request, nobody is notified');
select is(pg_temp.claims('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000a'), 0,
  'whoever got the request cannot make it notify the sender');
select results_eq(
  $$ select sender_name from public.claim_friend_request_notification(
       '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b') $$,
  $$ values ('Alice'::text) $$,
  'the sender''s call notifies the other person, naming who asked');
select is(pg_temp.claims('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b'), 0,
  'a request notifies only once');

-- Taking it back and asking again doesn't ring bob's phone again.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.remove_friend('00000000-0000-0000-0000-00000000000b');
select public.send_friend_request(pg_temp.code('00000000-0000-0000-0000-00000000000b'));
reset role;
set local role service_role;
select is(pg_temp.claims('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b'), 0,
  'a new request to the same person within 14 days does not notify again');

-- After 14 days, a new request notifies again.
reset role;
update private.friend_request_notifications set sent_at = now() - interval '15 days'
where sender_id = '00000000-0000-0000-0000-00000000000a';
set local role service_role;
select is(pg_temp.claims('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b'), 1,
  'after 14 days it may notify again');


-- A request that was answered doesn't notify.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select public.send_friend_request(pg_temp.code('00000000-0000-0000-0000-00000000000b'));
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.answer_friend_request('00000000-0000-0000-0000-00000000000c', false);
reset role;
set local role service_role;
select is(pg_temp.claims('00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000b'), 0,
  'a request that got "Not now" does not notify');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select public.send_friend_request(pg_temp.code('00000000-0000-0000-0000-00000000000a'));
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.answer_friend_request('00000000-0000-0000-0000-00000000000c', true);
reset role;
set local role service_role;
select is(pg_temp.claims('00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000a'), 0,
  'nor does one that was already accepted');


-- Only right after sending.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select public.send_friend_request(pg_temp.code('00000000-0000-0000-0000-00000000000a'));
reset role;
update private.friendships set created_at = now() - interval '11 minutes'
where requested_by = '00000000-0000-0000-0000-00000000000d';
set local role service_role;
select is(pg_temp.claims('00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-00000000000a'), 0,
  'only requests sent in the last 10 minutes notify');


-- At most 10 an hour per sender: erin notified ten people in the last hour.
reset role;
insert into private.friend_request_notifications (sender_id, recipient_id, sent_at)
select '00000000-0000-0000-0000-00000000000e', ('00000000-0000-0000-0001-' || lpad(i::text, 12, '0'))::uuid,
  now() - interval '30 minutes'
from generate_series(1, 10) as i;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select public.send_friend_request(pg_temp.code('00000000-0000-0000-0000-00000000000c'));
reset role;
set local role service_role;
select is(pg_temp.claims('00000000-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-00000000000c'), 0,
  'the eleventh notification in an hour does not go out');
reset role;
update private.friend_request_notifications set sent_at = now() - interval '61 minutes'
where sender_id = '00000000-0000-0000-0000-00000000000e';
set local role service_role;
select is(pg_temp.claims('00000000-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-00000000000c'), 1,
  'an hour later it does');


-- The nightly clean-up keeps nothing older than 14 days.
reset role;
update private.friend_request_notifications set sent_at = now() - interval '15 days'
where sender_id = '00000000-0000-0000-0000-00000000000e' and recipient_id <> '00000000-0000-0000-0000-00000000000c';
select ok(exists (select 1 from cron.job where jobname = 'delete-old-friend-request-notifications'),
  'a daily job deletes old rows');
do $$ begin execute (select command from cron.job where jobname = 'delete-old-friend-request-notifications'); end $$;
select results_eq(
  $$ select sender_id, recipient_id from private.friend_request_notifications order by sender_id, recipient_id $$,
  $$ values ('00000000-0000-0000-0000-00000000000a'::uuid, '00000000-0000-0000-0000-00000000000b'::uuid),
            ('00000000-0000-0000-0000-00000000000e'::uuid, '00000000-0000-0000-0000-00000000000c'::uuid) $$,
  'it deletes rows older than 14 days and keeps the recent ones');

select * from finish();
rollback;
