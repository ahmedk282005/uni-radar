-- leave/rename/new invite code, the wrong-code limit, ghost mode and account deletion.
begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@test.local', '{"display_name":"Alice"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@test.local',   '{"display_name":"Bob"}'),
  ('00000000-0000-0000-0000-00000000000c', 'carol@test.local', '{"display_name":"Carol"}');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- alice: two groups ("Shared" with bob, "Solo" alone).
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
create temp table t_shared on commit drop as select * from public.create_group('Shared');
create temp table t_solo on commit drop as select * from public.create_group('Solo');
grant select on t_shared, t_solo to authenticated;

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select isnt((select public.join_group((select invite_code from t_shared))), null, 'bob joins Shared');

-- Several groups at once.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.groups), 2, 'alice sees both of her groups');

-- rename_group: members only.
select is((select name from public.rename_group((select id from t_shared), '  Lerngruppe ')), 'Lerngruppe',
  'a member can rename a group');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select throws_ok(format('select public.rename_group(%s, ''Hacked'')', (select id from t_shared)),
  'P0002', null, 'a stranger cannot rename a group');
select throws_ok(format('select public.new_invite_code(%s)', (select id from t_shared)),
  'P0002', null, 'a stranger cannot make a new invite code');
select throws_ok(format('select public.leave_group(%s)', (select id from t_shared)),
  'P0002', null, 'a stranger cannot leave a group they are not in');

-- new_invite_code: the old code stops working.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
create temp table t_new on commit drop as select * from public.new_invite_code((select id from t_shared));
grant select on t_new to authenticated;
select isnt((select invite_code from t_new), (select invite_code from t_shared), 'the code changes');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is((select public.join_group((select invite_code from t_shared))), null, 'the old code no longer works');

-- Wrong-code limit: carol has 1 failure now; 9 more are allowed, then she's refused,
-- even with a correct code.
select is((select count(*)::int from generate_series(1, 9) n cross join lateral (select (select public.join_group('ZZZZZ' || n)) as g) x where x.g is null), 9,
  'nine more wrong codes are answered normally');
select throws_ok(format('select public.join_group(%L)', (select invite_code from t_new)),
  'UR429', null, 'after 10 wrong codes in an hour joining is refused');
select is((select count(*)::int from public.groups), 0, 'the refused join did not add carol');
reset role;
-- Only carol's rows: a local database may hold failures from manual testing.
select is((select count(*)::int from private.invite_code_failures
           where user_id = '00000000-0000-0000-0000-00000000000c'), 10, 'only failures are recorded');

-- Ghost mode: the app can hide its own row, and a hidden row can't be set back by the
-- detection functions' filter (.neq status hidden) — tested here as plain SQL.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
update public.presence set status = 'hidden', building = null where user_id = auth.uid();
select is((select status from public.presence where user_id = auth.uid()), 'hidden', 'bob can turn on ghost mode');
update public.presence set status = 'at_uni' where user_id = auth.uid() and status <> 'hidden';
select is((select status from public.presence where user_id = auth.uid()), 'hidden',
  'an update that skips hidden rows leaves ghost mode on');
update public.presence set status = 'not_at_uni' where user_id = auth.uid() and status = 'hidden';
select is((select status from public.presence where user_id = auth.uid()), 'not_at_uni', 'bob can leave ghost mode');

-- leave_group: the last member takes the group with them.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select lives_ok(format('select public.leave_group(%s)', (select id from t_solo)), 'alice leaves Solo');
reset role;
select is((select count(*)::int from public.groups where id = (select id from t_solo)), 0,
  'an empty group is deleted');
select is((select count(*)::int from public.groups where id = (select id from t_shared)), 1,
  'a group with members stays');

-- delete_my_account: alice's data is gone, Shared stays for bob.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select lives_ok('select public.delete_my_account()', 'alice deletes her account');
reset role;
select is((select count(*)::int from auth.users where id = '00000000-0000-0000-0000-00000000000a'), 0, 'login deleted');
select is(
  (select count(*)::int from public.profiles where id = '00000000-0000-0000-0000-00000000000a')
  + (select count(*)::int from public.presence where user_id = '00000000-0000-0000-0000-00000000000a')
  + (select count(*)::int from public.group_members where user_id = '00000000-0000-0000-0000-00000000000a'),
  0, 'profile, presence and memberships deleted');

-- bob deletes his account too: Shared has no members left and disappears.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.delete_my_account();
reset role;
select is((select count(*)::int from public.groups where id = (select id from t_shared)), 0,
  'a group whose last member deleted their account is deleted');

select * from finish();
rollback;
