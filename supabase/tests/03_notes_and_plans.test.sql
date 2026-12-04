-- Notes and plans: who may read and write them, and that both disappear when they should.
-- alice and bob share a group; carol is in a group of her own (a stranger to them).
begin;
create extension if not exists pgtap with schema extensions;
select plan(26);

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


-- ---------------------------------------------------------------------------
-- Notes
-- ---------------------------------------------------------------------------

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
update public.presence set note = 'coming at 2' where user_id = '00000000-0000-0000-0000-00000000000a';
select is((select note from public.presence where user_id = '00000000-0000-0000-0000-00000000000a'), null,
  'no note while not at uni');

update public.presence set status = 'at_uni', note = 'library till 3'
where user_id = '00000000-0000-0000-0000-00000000000a';
select is((select note from public.presence where user_id = '00000000-0000-0000-0000-00000000000a'),
  'library till 3', 'a note while at uni is saved');
select isnt((select note_set_at from public.presence where user_id = '00000000-0000-0000-0000-00000000000a'),
  null, 'the note gets a timestamp');
select ok(not has_column_privilege('authenticated', 'public.presence', 'note_set_at', 'update'),
  'the app cannot set the note timestamp');
select throws_ok(
  $$update public.presence set note = repeat('x', 41) where user_id = '00000000-0000-0000-0000-00000000000a'$$,
  '23514', null, 'a note is at most 40 characters');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is((select note from public.presence where user_id = '00000000-0000-0000-0000-00000000000a'),
  'library till 3', 'a group friend can read the note');
update public.presence set note = 'hacked' where user_id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from public.presence where note is not null), 0,
  'a stranger sees no notes');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is((select note from public.presence where user_id = '00000000-0000-0000-0000-00000000000a'),
  'library till 3', 'nobody else can change your note');

update public.presence set status = 'not_at_uni' where user_id = '00000000-0000-0000-0000-00000000000a';
select is((select note from public.presence where user_id = '00000000-0000-0000-0000-00000000000a'), null,
  'leaving campus deletes the note');

update public.presence set status = 'at_uni', note = 'Mensa?' where user_id = '00000000-0000-0000-0000-00000000000a';
update public.presence set status = 'hidden' where user_id = '00000000-0000-0000-0000-00000000000a';
select is((select note from public.presence where user_id = '00000000-0000-0000-0000-00000000000a'), null,
  'ghost mode deletes the note');


-- ---------------------------------------------------------------------------
-- Plans
-- ---------------------------------------------------------------------------

reset role;
select ok(not has_function_privilege('anon', 'public.create_plan(bigint, text, timestamptz)', 'execute'),
  'anon cannot post a plan');
select ok(not has_table_privilege('authenticated', 'public.plans', 'insert'),
  'the app cannot write plans directly');
select is((select count(*)::int from cron.job where jobname = 'delete-expired-plans'), 1,
  'expired plans are deleted by a scheduled job');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
create temp table t_plan on commit drop as
  select public.create_plan((select id from t_group), ' Mensa ', now() + interval '20 minutes') as id;
grant select on t_plan to authenticated;
select is((select title from public.plans where id = (select id from t_plan)), 'Mensa',
  'alice posts a plan (title trimmed)');
select is((select answer from public.plan_answers where plan_id = (select id from t_plan)), 'in',
  'whoever posts a plan is in');
select throws_ok(format('select public.create_plan(%s, ''Old'', now() - interval ''1 hour'')', (select id from t_group)),
  '22023', null, 'a plan must be for today, not the past');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.plans), 1, 'bob sees the plan of his group');
select public.answer_plan((select id from t_plan), 'out');
select public.answer_plan((select id from t_plan), 'in');
select is((select answer from public.plan_answers
           where plan_id = (select id from t_plan) and user_id = '00000000-0000-0000-0000-00000000000b'),
  'in', 'answering again changes the answer');
select throws_ok(format('select public.delete_plan(%s)', (select id from t_plan)),
  '42501', null, 'only whoever posted a plan can delete it');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from public.plans), 0, 'a stranger sees no plans');
select is((select count(*)::int from public.plan_answers), 0, 'a stranger sees no answers');
select throws_ok(format('select public.answer_plan(%s, ''in'')', (select id from t_plan)),
  '42501', null, 'a stranger cannot answer');
select throws_ok(format('select public.create_plan(%s, ''Hi'', now())', (select id from t_group)),
  '42501', null, 'a stranger cannot post to the group');

-- An hour after its time the plan is gone for everyone.
reset role;
update public.plans set starts_at = now() - interval '2 hours' where id = (select id from t_plan);
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.plans), 0, 'an expired plan is hidden');
select throws_ok(format('select public.answer_plan(%s, ''in'')', (select id from t_plan)),
  '42501', null, 'an expired plan cannot be answered');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.delete_plan((select id from t_plan));
reset role;
select is((select count(*)::int from public.plan_answers where plan_id = (select id from t_plan)), 0,
  'deleting a plan deletes its answers');

select * from finish();
rollback;
