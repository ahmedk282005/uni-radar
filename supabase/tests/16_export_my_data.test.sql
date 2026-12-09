-- "Download my data" (#162): export_my_data() returns the caller's own data and nothing else.
-- a is in a group with b, friends with c, sent d a request that d turned down ("Not now") and
-- turned down e's request. z is in no group and has no friends.
begin;
create extension if not exists pgtap with schema extensions;
select plan(25);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local', '{"display_name":"A"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local', '{"display_name":"B"}'),
  ('00000000-0000-0000-0000-00000000000c', 'c@test.local', '{"display_name":"C"}'),
  ('00000000-0000-0000-0000-00000000000d', 'd@test.local', '{"display_name":"D"}'),
  ('00000000-0000-0000-0000-00000000000e', 'e@test.local', '{"display_name":"E"}'),
  ('00000000-0000-0000-0000-000000000009', 'z@test.local', '{"display_name":"Z"}');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- a's group with b.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
create temp table t_group on commit drop as select * from public.create_group('Lerngruppe');
grant select on t_group to authenticated, service_role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.join_group((select invite_code from t_group));
reset role;

-- The rest is written as postgres: the features' own tests cover how the app writes it.
insert into private.friendships (user_a, user_b, requested_by, status, answered_at) values
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000c',
   '00000000-0000-0000-0000-00000000000c', 'accepted', now()),
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000d',
   '00000000-0000-0000-0000-00000000000a', 'declined', now()),
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000e',
   '00000000-0000-0000-0000-00000000000e', 'declined', now());
insert into public.plans (group_id, created_by, title, starts_at) values
  ((select id from t_group), '00000000-0000-0000-0000-00000000000a', 'Mensa', now() + interval '1 hour'),
  ((select id from t_group), '00000000-0000-0000-0000-00000000000b', 'Lernen', now() + interval '2 hours');
insert into public.plan_answers (plan_id, user_id, answer) values
  ((select id from public.plans where title = 'Lernen'), '00000000-0000-0000-0000-00000000000a', 'in'),
  ((select id from public.plans where title = 'Mensa'), '00000000-0000-0000-0000-00000000000b', 'out');
insert into public.arrival_alerts (follower_id, friend_id) values
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b'),
  ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000a');
insert into public.arrival_alert_blocks (owner_id, blocked_id) values
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000c');
insert into private.pings (sender_id, recipient_id) values
  ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000a');
insert into private.push_tokens (token, user_id, platform) values
  ('ExponentPushToken[abcdefghijklmnopqrstuv]', '00000000-0000-0000-0000-00000000000a', 'android');
insert into private.missed_pings (user_id, missed) values ('00000000-0000-0000-0000-00000000000a', 4);
insert into public.feedback (user_id, message) values
  ('00000000-0000-0000-0000-00000000000a', 'Tolle App'),
  ('00000000-0000-0000-0000-00000000000b', 'Not from a');
insert into private.friend_codes (user_id, code) values ('00000000-0000-0000-0000-00000000000a', 'FRIENDCODE1');

-- The export as a, and as z, kept for the checks below.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
create temp table t_export on commit drop as select public.export_my_data() as a_data;
select pg_temp.act_as('00000000-0000-0000-0000-000000000009');
alter table t_export add column z_data jsonb;
update t_export set z_data = public.export_my_data();
reset role;


-- Who may call it.
select ok(not has_function_privilege('anon', 'public.export_my_data()', 'execute'),
  'signed-out visitors cannot export anything');
select ok(has_function_privilege('authenticated', 'public.export_my_data()', 'execute'),
  'signed-in people can export their data');
select pg_temp.act_as(null);
select throws_ok('select public.export_my_data()', '42501', 'You must be signed in.',
  'without a login there is nothing to export');
reset role;

-- a's own data.
select is((select a_data #>> '{account,email}' from t_export), 'a@test.local', 'the account is a''s');
select is((select a_data #>> '{profile,display_name}' from t_export), 'A', 'the profile is a''s');
select ok((select a_data ? 'presence' and a_data ->> 'presence' is not null from t_export),
  'the status row is in it');
select is((select a_data -> 'groups' -> 0 ->> 'name' from t_export), 'Lerngruppe', 'a''s group is in it');
select is((select (a_data -> 'groups' -> 0 ->> 'members')::int from t_export), 2, 'with how many are in it');
select is((select a_data -> 'groups' -> 0 ->> 'created_by_you' from t_export), 'true', 'and that a made it');
select is((select jsonb_array_length(a_data -> 'plans_created') from t_export), 1, 'the plan a made');
select is((select a_data -> 'plan_answers' -> 0 ->> 'plan' from t_export), 'Lernen', 'the answer a gave');
select is((select a_data -> 'arrival_alerts_you_follow' -> 0 ->> 'name' from t_export), 'B',
  'whom a follows');
select is((select a_data -> 'arrival_alerts_following_you' -> 0 ->> 'name' from t_export), 'B',
  'who follows a (the app shows it too)');
select is((select a_data -> 'arrival_alert_blocks' -> 0 ->> 'name' from t_export), 'C', 'whom a blocked');
select is((select a_data -> 'pings_received' -> 0 ->> 'from' from t_export), 'B', 'the ping a got');
select is((select a_data -> 'missed_pings' ->> 'missed' from t_export), '4', 'the number of missed pings');
select ok((select jsonb_array_length(a_data -> 'feedback') = 1
  and a_data -> 'feedback' -> 0 ->> 'message' = 'Tolle App' from t_export), 'only the feedback a wrote');

-- Friends: as the app shows them to a.
select set_eq($$ select f ->> 'name' || ':' || (f ->> 'status') from t_export, jsonb_array_elements(a_data -> 'friends') f $$,
  array['C:accepted', 'D:pending', 'E:declined'],
  'friends and requests, with D''s "Not now" still pending for a (as in the app)');
select is((select a_data -> 'friends' from t_export) @? '$[*] ? (@.name == "D").answered_at ? (@ != null)', false,
  'and no answer time that would give D''s "Not now" away');

-- What stays out.
select ok((select not (a_data::text like '%' || (select invite_code from t_group) || '%') from t_export),
  'no group invite code');
select ok((select not (a_data::text like '%FRIENDCODE1%') from t_export), 'no friend code');
select is((select a_data -> 'push_tokens' -> 0 ->> 'token' from t_export), 'ExponentPushToken[abcd…',
  'push tokens only shortened');
select ok((select not (a_data::text like '%00000000-0000-0000-0000-00000000000b%') from t_export),
  'no other person''s id');


-- z gets only z.
select is((select z_data #>> '{account,email}' from t_export), 'z@test.local', 'z gets z''s account');
select ok((select jsonb_array_length(z_data -> 'groups') = 0 and jsonb_array_length(z_data -> 'friends') = 0
  and jsonb_array_length(z_data -> 'feedback') = 0 and jsonb_array_length(z_data -> 'pings_received') = 0
  from t_export), 'and nothing of a''s or anyone else''s');

select * from finish();
rollback;
