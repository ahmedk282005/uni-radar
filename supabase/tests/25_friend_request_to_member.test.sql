-- "Add friend" from a group's member list: send_friend_request_to_member(person). alice, bob and
-- erin share a group; carol is a stranger to everyone; dave is in another group with carol only.
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@test.local', '{"display_name":"Alice"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@test.local',   '{"display_name":"Bob"}'),
  ('00000000-0000-0000-0000-00000000000c', 'carol@test.local', '{"display_name":"Carol"}'),
  ('00000000-0000-0000-0000-00000000000d', 'dave@test.local',  '{"display_name":"Dave"}'),
  ('00000000-0000-0000-0000-00000000000e', 'erin@test.local',  '{"display_name":"Erin"}'),
  ('00000000-0000-0000-0000-00000000000f', 'frank@test.local', '{"display_name":"Frank"}');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
create temp table t_group on commit drop as select * from public.create_group('Lerngruppe');
grant select on t_group to authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.join_group((select invite_code from t_group));
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select public.join_group((select invite_code from t_group));
select pg_temp.act_as('00000000-0000-0000-0000-00000000000f');
select public.join_group((select invite_code from t_group));
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
create temp table t_group2 on commit drop as select * from public.create_group('Andere');
grant select on t_group2 to authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select public.join_group((select invite_code from t_group2));

-- Privileges.
reset role;
select ok(not has_function_privilege('anon', 'public.send_friend_request_to_member(uuid)', 'execute'),
  'anon cannot send requests');
select ok(has_function_privilege('authenticated', 'public.send_friend_request_to_member(uuid)', 'execute'),
  'signed-in people can');

-- Signed out.
select pg_temp.act_as(null);
select throws_ok($$select * from public.send_friend_request_to_member('00000000-0000-0000-0000-00000000000b')$$,
  '42501', null, 'signed out: no request');

-- Alice asks bob: pending, bob sees it, nobody else does.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is((select status from public.send_friend_request_to_member('00000000-0000-0000-0000-00000000000b')),
  'pending', 'alice sends bob a request');
select is((select display_name from public.send_friend_request_to_member('00000000-0000-0000-0000-00000000000b')),
  'Bob', 'and gets his name back');
reset role;
select is((select count(*)::int from private.friendships), 1, 'asking twice stores one request');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is((select direction from public.my_friend_requests()), 'incoming', 'bob sees an incoming request');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select is((select count(*)::int from public.my_friend_requests()), 0, 'erin sees nothing');

-- Only people from a shared group.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select throws_ok($$select * from public.send_friend_request_to_member('00000000-0000-0000-0000-00000000000c')$$,
  'UR423', null, 'a stranger cannot be asked this way');
select throws_ok($$select * from public.send_friend_request_to_member('00000000-0000-0000-0000-0000000000ff')$$,
  'UR423', null, 'an id that does not exist gets the same answer');
select throws_ok($$select * from public.send_friend_request_to_member('00000000-0000-0000-0000-00000000000a')$$,
  'UR422', null, 'not yourself');
select throws_ok($$select * from public.send_friend_request_to_member(null)$$, 'UR422', null, 'not nobody');

-- Asking someone who asked you first makes you friends.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select public.send_friend_request_to_member('00000000-0000-0000-0000-00000000000a');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is((select status from public.send_friend_request_to_member('00000000-0000-0000-0000-00000000000e')),
  'accepted', 'a request in the other direction means friends now');
select is((select count(*)::int from public.my_friends()), 1, 'erin is in alice''s friends');

-- A "Not now" is not given away: bob declines, alice still sees "pending" when she asks again.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.answer_friend_request('00000000-0000-0000-0000-00000000000a', false);
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is((select status from public.send_friend_request_to_member('00000000-0000-0000-0000-00000000000b')),
  'pending', 'after "Not now" alice still sees "Request sent"');

-- Blocks: bob blocks alice, then she asks again; she sees "pending", nothing is stored.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.block_person('00000000-0000-0000-0000-00000000000a');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is((select status from public.send_friend_request_to_member('00000000-0000-0000-0000-00000000000b')),
  'pending', 'a blocked sender still sees "Request sent"');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.my_friend_requests()), 0, 'but bob gets nothing');
-- And the other way: bob cannot ask alice after blocking her.
select is((select status from public.send_friend_request_to_member('00000000-0000-0000-0000-00000000000a')),
  'pending', 'the blocker asking gets the same quiet answer');

-- Limit: 20 waiting requests, like send_friend_request(code).
reset role;
insert into auth.users (id, email, raw_user_meta_data)
select gen_random_uuid(), 'x' || n || '@test.local', '{"display_name":"X"}'::jsonb from generate_series(1, 20) n;
insert into private.friendships (user_a, user_b, requested_by)
select least(u.id, '00000000-0000-0000-0000-00000000000a'), greatest(u.id, '00000000-0000-0000-0000-00000000000a'),
  '00000000-0000-0000-0000-00000000000a'
from auth.users u where u.email like 'x%@test.local';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select throws_ok($$select * from public.send_friend_request_to_member('00000000-0000-0000-0000-00000000000f')$$,
  'UR420', null, 'at most 20 requests waiting');

select * from finish();
rollback;
