-- One-to-one friends (#96): codes, requests, "Not now", removing, and what friends can see.
-- alice and bob share a group. carol and dave have no group (the couple). erin and frank are
-- only there for the limits.
begin;
create extension if not exists pgtap with schema extensions;
select plan(67);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@test.local', '{"display_name":"Alice"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@test.local',   '{"display_name":"Bob"}'),
  ('00000000-0000-0000-0000-00000000000c', 'carol@test.local', '{"display_name":"Carol"}'),
  ('00000000-0000-0000-0000-00000000000d', 'dave@test.local',  '{"display_name":"Dave"}'),
  ('00000000-0000-0000-0000-00000000000e', 'erin@test.local',  '{"display_name":"Erin"}'),
  ('00000000-0000-0000-0000-00000000000f', 'frank@test.local', '{"display_name":"Frank"}');

-- Everyone's friend code, as they see it in the app (the tests can't read private tables while
-- acting as someone).
create temp table t_codes (user_id uuid primary key, code text) on commit drop;
create temp table t_old_code (code text) on commit drop;
grant select, insert, update on t_codes, t_old_code to authenticated, service_role;

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

create function pg_temp.code(uid uuid) returns text language sql as $$
  select code from t_codes where user_id = uid;
$$;

-- The calling user saves their code (my_friend_code makes it on first use).
create function pg_temp.save_my_code() returns void language sql as $$
  insert into t_codes values ((select auth.uid()), public.my_friend_code());
$$;

-- How many of `person`'s rows the current user can read: 2 = profile and status, 0 = nothing.
create function pg_temp.visible(person uuid) returns integer language sql as $$
  select (select count(*)::int from public.profiles where id = person)
       + (select count(*)::int from public.presence where user_id = person);
$$;

-- The friendship row of two people, as the database stores it.
create function pg_temp.pair_status(x uuid, y uuid) returns text language sql as $$
  select status from private.friendships where user_a = least(x, y) and user_b = greatest(x, y);
$$;

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
create temp table t_group on commit drop as select * from public.create_group('Lerngruppe');
grant select on t_group to authenticated, service_role;
select pg_temp.save_my_code();
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.join_group((select invite_code from t_group));
select pg_temp.save_my_code();
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select pg_temp.save_my_code();


-- Who may call what.
reset role;
select ok(not has_table_privilege('authenticated', 'private.friendships', 'select'),
  'signed-in users cannot read friendships directly');
select ok(not has_table_privilege('authenticated', 'private.friend_codes', 'select'),
  'nor anybody''s friend code');
select is_empty($$
  select p.oid::regprocedure::text from pg_proc p
  where p.pronamespace = 'public'::regnamespace and p.proname like '%friend%'
    and has_function_privilege('anon', p.oid, 'execute')
$$, 'signed-out visitors cannot call any friend function');
select ok(not has_function_privilege('authenticated', 'private.can_see_each_other(uuid, uuid)', 'execute'),
  'the app cannot ask whether two other people are connected');


-- Codes.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select throws_ok($$ select * from private.friend_codes $$, '42501', null, 'codes cannot be listed');
select pg_temp.save_my_code();
select ok(pg_temp.code('00000000-0000-0000-0000-00000000000c') ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$',
  'a friend code is 6 easy-to-read characters');
select is(public.my_friend_code(), pg_temp.code('00000000-0000-0000-0000-00000000000c'),
  'the code stays the same until you ask for a new one');
insert into t_old_code select code from t_codes where user_id = '00000000-0000-0000-0000-00000000000c';
update t_codes set code = public.renew_friend_code() where user_id = '00000000-0000-0000-0000-00000000000c';
select isnt(pg_temp.code('00000000-0000-0000-0000-00000000000c'), (select code from t_old_code),
  'a new code replaces the old one');
select is(public.my_friend_code(), pg_temp.code('00000000-0000-0000-0000-00000000000c'),
  'and is the one shown from then on');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select is((select count(*)::int from public.send_friend_request((select code from t_old_code))), 0,
  'the old code stops working');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select throws_ok($$ select * from public.send_friend_request(pg_temp.code('00000000-0000-0000-0000-00000000000c')) $$,
  'UR422', null, 'nobody can friend themselves');
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select throws_ok($$ select public.my_friend_code() $$, '42501', null, 'signed out, there is no code');


-- A request shares nothing but names. carol asks dave (typed in lower case, with spaces).
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select results_eq(
  $$ select display_name, status from public.send_friend_request(' ' || lower(pg_temp.code('00000000-0000-0000-0000-00000000000d')) || ' ') $$,
  $$ values ('Dave'::text, 'pending'::text) $$,
  'a request names the person behind the code, and waits');
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000d'), 0,
  'while it waits, carol sees no profile or status of dave');
select results_eq($$ select display_name, direction from public.my_friend_requests() $$,
  $$ values ('Dave'::text, 'outgoing'::text) $$, 'carol sees her request as sent');
select is_empty($$ select * from public.my_friends() $$, 'not friends yet');
select throws_ok($$ select public.answer_friend_request('00000000-0000-0000-0000-00000000000d', true) $$,
  'P0002', null, 'the sender cannot accept her own request');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000c'), 0, 'dave sees nothing of carol either');
select results_eq($$ select display_name, direction from public.my_friend_requests() $$,
  $$ values ('Carol'::text, 'incoming'::text) $$, 'dave sees who asked him');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select throws_ok($$ select public.answer_friend_request('00000000-0000-0000-0000-00000000000c', true) $$,
  'P0002', null, 'nobody else can answer it');


-- Accepted: both see each other, like in a group of two.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select lives_ok($$ select public.answer_friend_request('00000000-0000-0000-0000-00000000000c', true) $$,
  'dave accepts');
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000c'), 2, 'now dave sees carol''s profile and status');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000d'), 2, 'and carol sees dave: both ways');
select results_eq($$ select display_name from public.my_friends() $$, $$ values ('Dave'::text) $$,
  'dave is on carol''s friends list');
select is_empty($$ select * from public.my_friend_requests() $$, 'no open requests are left');
select results_eq(
  $$ select status from public.send_friend_request(pg_temp.code('00000000-0000-0000-0000-00000000000d')) $$,
  $$ values ('accepted'::text) $$, 'asking a friend again changes nothing');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000c') + pg_temp.visible('00000000-0000-0000-0000-00000000000d'),
  0, 'a stranger sees neither of them');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
update public.presence set status = 'hidden' where user_id = '00000000-0000-0000-0000-00000000000d';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is((select status from public.presence where user_id = '00000000-0000-0000-0000-00000000000d'), 'hidden',
  'ghost mode hides dave from friends just like from groups');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
update public.presence set status = 'at_uni' where user_id = '00000000-0000-0000-0000-00000000000d';


-- Pings and arrival bells work between friends.
reset role;
set local role service_role;
select is((select result from public.claim_ping('00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000d')),
  'ok', 'friends can ping each other');

reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
update public.profiles set arrival_alerts_allowed = true where id = '00000000-0000-0000-0000-00000000000d';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
update public.profiles set arrival_alerts_allowed = true where id = '00000000-0000-0000-0000-00000000000c';
select lives_ok($$ select public.set_arrival_alert('00000000-0000-0000-0000-00000000000d', true) $$,
  'carol can ask to hear when dave arrives');
select is((select count(*)::int from public.people_i_may_follow() p where p = '00000000-0000-0000-0000-00000000000d'),
  1, 'dave is among the people carol may follow');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select public.set_arrival_alert('00000000-0000-0000-0000-00000000000c', true);
update public.presence set status = 'not_at_uni' where user_id = '00000000-0000-0000-0000-00000000000d';
update public.presence set status = 'at_uni' where user_id = '00000000-0000-0000-0000-00000000000d';
reset role;
set local role service_role;
select is((select recipient_ids from public.claim_arrival_notifications()), array['00000000-0000-0000-0000-00000000000c']::uuid[],
  'dave arriving tells carol');

reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select lives_ok($$ select public.set_arrival_block('00000000-0000-0000-0000-00000000000c', true) $$,
  'dave can keep a friend from following his arrivals');
select public.set_arrival_block('00000000-0000-0000-0000-00000000000c', false);
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select public.set_arrival_alert('00000000-0000-0000-0000-00000000000d', true);


-- Removing ends everything at once, both ways.
select public.remove_friend('00000000-0000-0000-0000-00000000000d');
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000d'), 0, 'after removing dave, carol sees nothing of him');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000c'), 0, 'and dave sees nothing of carol');
reset role;
select is((select count(*)::int from public.arrival_alerts
           where follower_id in ('00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000d')),
  0, 'the arrival bells between them end too');
set local role service_role;
select is((select result from public.claim_ping('00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000d')),
  'not_friends', 'and pings');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is_empty($$ select * from public.my_friends() $$, 'carol has no friends listed any more');
select lives_ok($$ select public.remove_friend('00000000-0000-0000-0000-00000000000d') $$, 'removing twice is harmless');


-- Removing a friend you also share a group with keeps what the group shares.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.send_friend_request(pg_temp.code('00000000-0000-0000-0000-00000000000a'));
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.answer_friend_request('00000000-0000-0000-0000-00000000000b', true);
update public.profiles set arrival_alerts_allowed = true where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.set_arrival_alert('00000000-0000-0000-0000-00000000000a', true);
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.remove_friend('00000000-0000-0000-0000-00000000000b');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000a'), 2,
  'bob still sees alice through their group');
reset role;
select is((select count(*)::int from public.arrival_alerts where follower_id = '00000000-0000-0000-0000-00000000000b'),
  1, 'and his arrival bell for her stays');


-- Both asked each other: friends at once.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.send_friend_request(pg_temp.code('00000000-0000-0000-0000-00000000000c'));
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select results_eq(
  $$ select status from public.send_friend_request(pg_temp.code('00000000-0000-0000-0000-00000000000a')) $$,
  $$ values ('accepted'::text) $$, 'when both send a request, they are friends at once');
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000a'), 2, 'and see each other');


-- "Not now" looks like no answer to the sender.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select public.send_friend_request(pg_temp.code('00000000-0000-0000-0000-00000000000b'));
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select lives_ok($$ select public.answer_friend_request('00000000-0000-0000-0000-00000000000d', false) $$,
  'bob says "Not now"');
select is_empty($$ select * from public.my_friend_requests() $$, 'the request leaves bob''s list');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select results_eq($$ select display_name, direction from public.my_friend_requests() $$,
  $$ values ('Bob'::text, 'outgoing'::text) $$, 'dave still sees his request as sent');
select results_eq(
  $$ select status from public.send_friend_request(pg_temp.code('00000000-0000-0000-0000-00000000000b')) $$,
  $$ values ('pending'::text) $$, 'asking again looks the same as before');
reset role;
select is(pg_temp.pair_status('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000d'),
  'declined', 'but changes nothing: no new request for bob');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000b'), 0, 'and dave sees nothing of bob');

-- 14 days later the request is over and dave may ask again.
reset role;
update private.friendships set created_at = now() - interval '15 days'
where user_a = '00000000-0000-0000-0000-00000000000b' and user_b = '00000000-0000-0000-0000-00000000000d';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select is_empty($$ select * from public.my_friend_requests() $$, 'after 14 days the request is gone');
select results_eq(
  $$ select status from public.send_friend_request(pg_temp.code('00000000-0000-0000-0000-00000000000b')) $$,
  $$ values ('pending'::text) $$, 'and dave may ask again');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select results_eq($$ select display_name, direction from public.my_friend_requests() $$,
  $$ values ('Dave'::text, 'incoming'::text) $$, 'bob gets the new request');

-- Removing a request you got is a "Not now" too, so the sender can't tell.
select public.remove_friend('00000000-0000-0000-0000-00000000000d');
reset role;
select is(pg_temp.pair_status('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000d'),
  'declined', 'removing a request you got counts as "Not now"');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select results_eq($$ select display_name, direction from public.my_friend_requests() $$,
  $$ values ('Bob'::text, 'outgoing'::text) $$, 'so dave still sees it as sent');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select lives_ok($$ select public.answer_friend_request('00000000-0000-0000-0000-00000000000d', true) $$,
  'bob can still change his mind');
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000d'), 2, 'and then sees dave');


-- Taking back a request you sent.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select public.send_friend_request(pg_temp.code('00000000-0000-0000-0000-00000000000b'));
select public.remove_friend('00000000-0000-0000-0000-00000000000b');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is_empty($$ select * from public.my_friend_requests() $$, 'a request taken back leaves bob''s list');


-- Limits: 10 wrong codes an hour (together with group invite codes). "000000" can never be a
-- code: 0 isn't in the alphabet.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select is((select count(*)::int from public.send_friend_request('000000')), 0, 'a wrong code returns nothing');
select count(*) from (select public.send_friend_request('000000') from generate_series(1, 9)) as tries;
select throws_ok(
  $$ select * from public.send_friend_request(pg_temp.code('00000000-0000-0000-0000-00000000000c')) $$,
  'UR429', null, 'after 10 wrong codes in an hour even a right one is refused');
select throws_ok($$ select public.join_group('000000') $$, 'UR429', null,
  'and group invite codes are refused too (one limit for both)');

-- At most 20 requests waiting for an answer, "Not now" ones included (or the limit would give
-- them away). frank has 15 waiting and 5 declined.
reset role;
insert into auth.users (id, email, raw_user_meta_data)
select ('00000000-0000-0000-0001-' || lpad(i::text, 12, '0'))::uuid, 'p' || i || '@test.local', '{"display_name":"P"}'
from generate_series(1, 20) as i;
insert into private.friendships (user_a, user_b, requested_by, status)
select '00000000-0000-0000-0000-00000000000f', ('00000000-0000-0000-0001-' || lpad(i::text, 12, '0'))::uuid,
  '00000000-0000-0000-0000-00000000000f', case when i <= 5 then 'declined' else 'pending' end
from generate_series(1, 20) as i;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000f');
select throws_ok(
  $$ select * from public.send_friend_request(pg_temp.code('00000000-0000-0000-0000-00000000000c')) $$,
  'UR420', null, '20 waiting requests are the limit');
reset role;
update private.friendships set created_at = now() - interval '15 days'
where user_b = '00000000-0000-0000-0001-000000000001';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000f');
select lives_ok(
  $$ select * from public.send_friend_request(pg_temp.code('00000000-0000-0000-0000-00000000000c')) $$,
  'an expired request makes room for a new one');


-- The nightly clean-up deletes expired requests and keeps friendships.
reset role;
select ok(exists (select 1 from cron.job where jobname = 'delete-expired-friend-requests'),
  'a daily job deletes expired requests');
do $$ begin execute (select command from cron.job where jobname = 'delete-expired-friend-requests'); end $$;
select is((select count(*)::int from private.friendships
           where status <> 'accepted' and created_at <= now() - interval '14 days'),
  0, 'it deletes every expired request');
select is((select count(*)::int from private.friendships where status = 'accepted'), 2,
  'and keeps the friendships (alice + carol, bob + dave)');


-- Deleting an account takes its friendships and code with it.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.delete_my_account();
reset role;
select is((select count(*)::int from private.friendships
           where '00000000-0000-0000-0000-00000000000a' in (user_a, user_b)),
  0, 'deleting an account removes its friendships');
select is((select count(*)::int from private.friend_codes where user_id = '00000000-0000-0000-0000-00000000000a'),
  0, 'and its friend code');

select * from finish();
rollback;
