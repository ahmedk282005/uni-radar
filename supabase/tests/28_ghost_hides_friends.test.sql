-- Ghost mode works both ways: while hidden, you can't read your people's presence.
-- alice and bob share a group; alice and carol are friends.
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@test.local', '{"display_name":"Alice"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@test.local',   '{"display_name":"Bob"}'),
  ('00000000-0000-0000-0000-00000000000c', 'carol@test.local', '{"display_name":"Carol"}');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
create temp table t_group on commit drop as select * from public.create_group('Lerngruppe');
grant select on t_group to authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.join_group((select invite_code from t_group));

reset role;
insert into private.friendships (user_a, user_b, status, requested_by)
values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000c', 'accepted',
        '00000000-0000-0000-0000-00000000000a');
update public.presence set status = 'at_uni' where user_id in
  ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000c');

-- Visible while alice is not hidden.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.presence where user_id = '00000000-0000-0000-0000-00000000000b'), 1,
  'a group member is visible while I am not hidden');
select is((select count(*)::int from public.presence where user_id = '00000000-0000-0000-0000-00000000000c'), 1,
  'a friend is visible while I am not hidden');

-- Alice turns on ghost mode.
update public.presence set status = 'hidden', building = null where user_id = auth.uid();
select is((select count(*)::int from public.presence where user_id = '00000000-0000-0000-0000-00000000000b'), 0,
  'hidden: group members'' presence is closed');
select is((select count(*)::int from public.presence where user_id = '00000000-0000-0000-0000-00000000000c'), 0,
  'hidden: friends'' presence is closed');
select is((select count(*)::int from public.presence where user_id = auth.uid()), 1,
  'hidden: I still see my own row');
select is((select count(*)::int from public.profiles where id = '00000000-0000-0000-0000-00000000000b'), 1,
  'hidden: names stay readable');

-- And back.
update public.presence set status = 'not_at_uni' where user_id = auth.uid();
select is((select count(*)::int from public.presence where user_id = '00000000-0000-0000-0000-00000000000b'), 1,
  'leaving ghost mode brings them back');

select * from finish();
rollback;
