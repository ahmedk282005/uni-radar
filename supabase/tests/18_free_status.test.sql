-- "I'm free" (#221): who may set it and see it, and that it disappears when it should.
-- alice and bob share a group; carol is in a group of her own (a stranger to them).
begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@test.local', '{"display_name":"Alice"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@test.local',   '{"display_name":"Bob"}'),
  ('00000000-0000-0000-0000-00000000000c', 'carol@test.local', '{"display_name":"Carol"}');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

create function pg_temp.alice_free_until() returns timestamptz language sql security definer as $$
  select free_until from public.presence where user_id = '00000000-0000-0000-0000-00000000000a';
$$;

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
create temp table t_group on commit drop as select * from public.create_group('Lerngruppe');
grant select on t_group to authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.join_group((select invite_code from t_group));
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select public.create_group('Carol only');

-- Who may call it, and how.
reset role;
select ok(not has_function_privilege('anon', 'public.set_free(integer)', 'execute'), 'anon cannot set free');
select ok(not has_column_privilege('authenticated', 'public.presence', 'free_until', 'update'),
  'the app cannot write free_until directly, only through set_free');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(public.set_free(30), false, 'nothing happens while not at uni');
select is(pg_temp.alice_free_until(), null, 'so no free time is stored');

update public.presence set status = 'at_uni' where user_id = '00000000-0000-0000-0000-00000000000a';
select is(public.set_free(30), true, 'at uni, free for 30 minutes');
select is(pg_temp.alice_free_until(), now() + interval '30 minutes', 'free until 30 minutes from now');
select is(public.set_free(120), true, 'a longer time replaces it');
select is(pg_temp.alice_free_until(), now() + interval '2 hours', 'free until 2 hours from now');
select throws_ok($$select public.set_free(600)$$, '22023', null, 'only the offered lengths');
select throws_ok($$select public.set_free(-30)$$, '22023', null, 'no negative lengths');

-- Who sees it.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select isnt((select free_until from public.presence where user_id = '00000000-0000-0000-0000-00000000000a'),
  null, 'a group friend sees that alice is free');
select is(public.set_free(30), false, 'bob, not at uni, cannot set himself free');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from public.presence where free_until is not null), 0, 'a stranger sees nobody free');

-- How it ends.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select ok((public.export_my_data() -> 'presence') ? 'free_until', '"Download my data" includes it');
select is(public.set_free(0), true, '0 ends it');
select is(pg_temp.alice_free_until(), null, 'not free any more');

select public.set_free(60);
update public.presence set status = 'hidden' where user_id = '00000000-0000-0000-0000-00000000000a';
select is(pg_temp.alice_free_until(), null, 'ghost mode ends it');

-- A time that has passed is tidied away at the next update (e.g. detection refreshing the row).
reset role;
update public.presence set status = 'at_uni' where user_id = '00000000-0000-0000-0000-00000000000a';
alter table public.presence disable trigger presence_set_timestamps;
update public.presence set free_until = now() - interval '1 minute'
where user_id = '00000000-0000-0000-0000-00000000000a';
alter table public.presence enable trigger presence_set_timestamps;
update public.presence set status = 'at_uni' where user_id = '00000000-0000-0000-0000-00000000000a';
select is(pg_temp.alice_free_until(), null, 'a free time in the past is removed');

select * from finish();
rollback;
