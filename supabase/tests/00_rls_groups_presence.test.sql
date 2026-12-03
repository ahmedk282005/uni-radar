-- Row-level security for profiles, presence, groups and group_members.
-- Run with: npx supabase test db   (local database only)
--
-- Three users: alice and bob share a group, carol is a signed-in stranger.
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

-- Signing up runs private.handle_new_user(), which creates profile + presence.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@test.local', '{"display_name":"Alice"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@test.local',   '{"display_name":"Bob"}'),
  ('00000000-0000-0000-0000-00000000000c', 'carol@test.local', '{"display_name":"Carol"}');

-- Counted by id: the local database may also hold the geofence lab's users.
select is((select count(*)::int from public.profiles where id::text like '00000000-%'), 3,
  'sign-up creates a profile');
select is((select count(*)::int from public.presence where user_id::text like '00000000-%' and status = 'not_at_uni'), 3,
  'sign-up creates a not_at_uni presence row');

-- Act as a user for the rest of the transaction (until the next call).
create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- alice creates a group, bob joins with the code.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
create temp table t_group on commit drop as select * from public.create_group('  Lerngruppe ');
grant select on t_group to authenticated;
select is((select name from t_group), 'Lerngruppe', 'create_group trims the name');
select matches((select invite_code from t_group), '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$',
  'invite code uses the unambiguous alphabet');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.groups), 0, 'bob sees no group before joining');
select lives_ok(
  format('select public.join_group(%L)', lower((select invite_code from t_group))),
  'join_group accepts a lower-case code');
select lives_ok(
  format('select public.join_group(%L)', (select invite_code from t_group)),
  'joining twice is harmless');
select is((select public.join_group('ZZZZZZ')), null, 'an unknown code returns nothing');

-- Group members see each other.
select is((select count(*)::int from public.profiles), 2, 'bob sees alice and himself');
select is((select count(*)::int from public.presence), 2, 'bob sees two presence rows');
select is((select count(*)::int from public.group_members), 2, 'bob sees both memberships');

-- bob can change his own status; the trigger stamps the timestamps.
update public.presence set status = 'at_uni', building = 'H'
  where user_id = '00000000-0000-0000-0000-00000000000b';
select is((select status from public.presence where user_id = '00000000-0000-0000-0000-00000000000b'),
  'at_uni', 'bob can update his own status');

-- …but not alice's (RLS: zero rows, no error).
update public.presence set status = 'at_uni'
  where user_id = '00000000-0000-0000-0000-00000000000a';
select is((select status from public.presence where user_id = '00000000-0000-0000-0000-00000000000a'),
  'not_at_uni', 'bob cannot update alice''s status');

-- Column grants: timestamps and ids are not writable from the app.
select throws_ok(
  'update public.presence set updated_at = now() - interval ''1 day'' where user_id = auth.uid()',
  '42501', null, 'updated_at cannot be set by the app');
select throws_ok(
  'update public.presence set status_since = now() where user_id = auth.uid()',
  '42501', null, 'status_since cannot be set by the app');
select throws_ok(
  'insert into public.presence (user_id) values (''00000000-0000-0000-0000-0000000000ff'')',
  '42501', null, 'presence rows cannot be inserted by the app');
select throws_ok(
  'insert into public.group_members (group_id, user_id) select id, auth.uid() from public.groups',
  '42501', null, 'memberships cannot be inserted directly');
select throws_ok(
  'update public.presence set building = ''H'', status = ''hidden'' where user_id = auth.uid()',
  '23514', null, 'a hidden row can never carry a building');

-- carol, a signed-in stranger, sees only herself.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from public.profiles), 1, 'stranger sees only her own profile');
select is((select count(*)::int from public.presence), 1, 'stranger sees only her own presence');
select is((select count(*)::int from public.groups), 0, 'stranger sees no groups');
select is((select count(*)::int from public.group_members), 0, 'stranger sees no memberships');

-- Signed-out (anon) gets nothing at all.
reset role;
set local role anon;
select throws_ok('select * from public.presence', '42501', null, 'anon cannot read presence');
select throws_ok('select public.join_group(''ABCDEF'')', '42501', null, 'anon cannot call join_group');

select * from finish();
rollback;
