-- Usual uni days (#120): only you set yours; your groups see them, strangers don't.
-- alice and bob share a group; carol is in a group of her own (a stranger to them).
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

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
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select public.create_group('Carol only');

-- Who may call what.
reset role;
select ok(not has_function_privilege('anon', 'public.set_usual_days(smallint[])', 'execute'),
  'anon cannot set usual days');
select ok(not has_column_privilege('authenticated', 'public.profiles', 'usual_days', 'update'),
  'the app cannot write the column directly, only through set_usual_days');
select is((select usual_days from public.profiles where id = '00000000-0000-0000-0000-00000000000a'),
  '{}'::smallint[], 'nobody has usual days until they pick some');

-- Setting your own: sorted, each day once.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(public.set_usual_days('{4,2,4}'::smallint[]), '{2,4}'::smallint[],
  'set_usual_days sorts and drops repeats');
select is((select usual_days from public.profiles where id = '00000000-0000-0000-0000-00000000000a'),
  '{2,4}'::smallint[], 'alice sees her own usual days');
select throws_ok($$ select public.set_usual_days('{6}'::smallint[]) $$,
  '22023', null, 'weekends are refused');
select throws_ok($$ select public.set_usual_days('{1,null}'::smallint[]) $$,
  '22023', null, 'an empty entry is refused');
select throws_ok($$ update public.profiles set usual_days = '{1}' where id = '00000000-0000-0000-0000-00000000000a' $$,
  '42501', null, 'a direct update of the column is refused');

-- Who can read them.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is((select usual_days from public.profiles where id = '00000000-0000-0000-0000-00000000000a'),
  '{2,4}'::smallint[], 'bob (same group) sees alice''s usual days');
select is(public.set_usual_days('{1,2,3,4,5}'::smallint[]), '{1,2,3,4,5}'::smallint[],
  'bob can set his own, every weekday');
reset role;
select is((select usual_days from public.profiles where id = '00000000-0000-0000-0000-00000000000a'),
  '{2,4}'::smallint[], 'bob setting his days left alice''s alone');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from public.profiles where id = '00000000-0000-0000-0000-00000000000a'),
  0, 'a stranger cannot see alice''s profile, so not her usual days either');

-- Clearing.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(public.set_usual_days('{}'::smallint[]), '{}'::smallint[], 'an empty list clears them');

select * from finish();
rollback;
