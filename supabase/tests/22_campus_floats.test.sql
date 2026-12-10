-- "I'm here" floats (Realtime Broadcast on 'campus:floats'): who may listen and who may send.
-- Realtime decides by trying a select and an insert on realtime.messages as the joining person,
-- with the channel name in the setting realtime.topic, and rolling back. These tests do the same.
-- a is at uni and in Everyone; b is at uni with "Show me in Everyone" off; c is hidden (ghost);
-- d was at uni 13 hours ago; e is not at uni.
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local', '{"display_name":"A"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local', '{"display_name":"B"}'),
  ('00000000-0000-0000-0000-00000000000c', 'c@test.local', '{"display_name":"C"}'),
  ('00000000-0000-0000-0000-00000000000d', 'd@test.local', '{"display_name":"D"}'),
  ('00000000-0000-0000-0000-00000000000e', 'e@test.local', '{"display_name":"E"}');

update public.presence set status = 'at_uni' where right(user_id::text, 1) in ('a', 'b', 'd');
update public.presence set status = 'hidden' where right(user_id::text, 1) = 'c';
update public.profiles set counted_on_campus = false where right(id::text, 1) = 'b';
alter table public.presence disable trigger user;
update public.presence set updated_at = now() - interval '13 hours' where right(user_id::text, 1) = 'd';
alter table public.presence enable trigger user;

-- One float that Realtime might have in the table, so "may listen" can be seen as a row.
insert into realtime.messages (topic, extension, event, payload, private)
values ('campus:floats', 'broadcast', 'float', '{"avatar":"🦊","taps":1}', true);
insert into realtime.messages (topic, extension, event, payload, private)
values ('some:other', 'broadcast', 'x', '{}', true);

create function pg_temp.join_as(uid uuid, topic text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  select set_config('realtime.topic', topic, true);
  set local role authenticated;
$$;

-- What a person may see when joining a channel: the rows of that channel they can read.
create function pg_temp.visible() returns bigint language sql as $$
  select count(*) from realtime.messages where topic = (select realtime.topic());
$$;
grant execute on function pg_temp.visible() to authenticated, anon;

-- Sending: what Realtime tries before letting a broadcast through.
create function pg_temp.send() returns void language sql as $$
  insert into realtime.messages (topic, extension, event, payload, private)
  values ((select realtime.topic()), 'broadcast', 'float', '{"avatar":"🦊","taps":1}', true);
$$;
grant execute on function pg_temp.send() to authenticated, anon;

-- Listening.
select pg_temp.join_as('00000000-0000-0000-0000-00000000000a', 'campus:floats');
select is(pg_temp.visible(), 1::bigint, 'someone at uni can listen to floats');
reset role;
select pg_temp.join_as('00000000-0000-0000-0000-00000000000e', 'campus:floats');
select is(pg_temp.visible(), 1::bigint, 'someone not at uni can listen to floats too');
reset role;
select pg_temp.join_as('00000000-0000-0000-0000-00000000000e', 'some:other');
select is(pg_temp.visible(), 0::bigint, 'the policies open no other channel');
reset role;
select set_config('realtime.topic', 'campus:floats', true);
set local role anon;
select is(pg_temp.visible(), 0::bigint, 'signed-out visitors cannot listen');
reset role;

-- Sending.
select pg_temp.join_as('00000000-0000-0000-0000-00000000000a', 'campus:floats');
select lives_ok('select pg_temp.send()', 'someone at uni in Everyone can send a float');
reset role;
select pg_temp.join_as('00000000-0000-0000-0000-00000000000b', 'campus:floats');
select throws_ok('select pg_temp.send()', '42501', null, 'someone who left Everyone cannot send');
reset role;
select pg_temp.join_as('00000000-0000-0000-0000-00000000000c', 'campus:floats');
select throws_ok('select pg_temp.send()', '42501', null, 'someone in ghost mode cannot send');
reset role;
select pg_temp.join_as('00000000-0000-0000-0000-00000000000d', 'campus:floats');
select throws_ok('select pg_temp.send()', '42501', null, 'an at-uni status older than 12 hours cannot send');
reset role;
select pg_temp.join_as('00000000-0000-0000-0000-00000000000e', 'campus:floats');
select throws_ok('select pg_temp.send()', '42501', null, 'someone not at uni cannot send');
reset role;
select pg_temp.join_as('00000000-0000-0000-0000-00000000000a', 'some:other');
select throws_ok('select pg_temp.send()', '42501', null, 'being at uni opens no other channel for sending');
reset role;
select set_config('realtime.topic', 'campus:floats', true);
set local role anon;
select throws_ok('select pg_temp.send()', '42501', null, 'signed-out visitors cannot send');
reset role;

-- The helper answers only for the caller and is closed to signed-out visitors.
select ok(not has_function_privilege('anon', 'private.can_send_campus_float()', 'execute'),
  'signed-out visitors cannot call the helper');
-- Nothing about floats is kept: no table of ours mentions them.
select is_empty($$
  select table_name from information_schema.tables
  where table_schema in ('public', 'private') and table_name ilike '%float%'
$$, 'floats leave no table behind');

select * from finish();
rollback;
