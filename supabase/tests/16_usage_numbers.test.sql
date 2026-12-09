-- Usage numbers (#175): what gets counted, that each person counts once a day, and that nobody
-- can read any of it from the app.
-- a and b share a group, c goes into ghost mode, d signed up four weeks ago and stopped, s is a
-- stranger.
begin;
create extension if not exists pgtap with schema extensions;
select plan(42);

-- A clean slate inside this test (all rolled back at the end): the local stack's own scheduled
-- jobs may already have written today's row.
delete from private.usage_daily;
delete from private.last_active;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local', '{"display_name":"A"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local', '{"display_name":"B"}'),
  ('00000000-0000-0000-0000-00000000000c', 'c@test.local', '{"display_name":"C"}'),
  ('00000000-0000-0000-0000-00000000000d', 'd@test.local', '{"display_name":"D"}'),
  ('00000000-0000-0000-0000-000000000009', 's@test.local', '{"display_name":"S"}');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- Today's numbers (read as the database owner).
create function pg_temp.today() returns private.usage_daily language sql as $$
  select * from private.usage_daily where day = private.berlin_today();
$$;

create function pg_temp.set_status(letter text, new_status text) returns void language sql as $$
  update public.presence set status = new_status where right(user_id::text, 1) = letter;
$$;


-- ---------------------------------------------------------------------------
-- Nobody can read the numbers from the app
-- ---------------------------------------------------------------------------

select ok(not has_function_privilege('anon', 'public.note_app_open()', 'execute'),
  'signed-out visitors cannot report an app open');
select ok(has_function_privilege('authenticated', 'public.note_app_open()', 'execute'),
  'signed-in people can');

select pg_temp.act_as('00000000-0000-0000-0000-000000000009');
select throws_ok('select * from private.usage_daily', '42501', null, 'the app cannot read the daily numbers');
select throws_ok('select * from private.usage_weekly', '42501', null, 'nor the weekly ones');
select throws_ok('select * from private.last_active', '42501', null, 'nor anyone''s last active day');
select throws_ok('select private.record_usage()', '42501', null, 'nor run the hourly count');
select throws_ok('select private.delete_expired_plans()', '42501', null, 'nor the plan clean-up');
reset role;

select ok(not has_table_privilege('service_role', 'private.usage_daily', 'select'),
  'not even the secret key: only the database owner (dashboard)');

-- The daily numbers are totals only: no column that could hold a person.
select is_empty($$
  select column_name from information_schema.columns
  where table_schema = 'private' and table_name in ('usage_daily', 'usage_weekly')
    and (data_type not in ('integer', 'bigint', 'numeric', 'date'))
$$, 'the daily and weekly numbers hold only numbers and dates (no user ids, no names)');


-- ---------------------------------------------------------------------------
-- Sign-ups and opening the app
-- ---------------------------------------------------------------------------

select is((pg_temp.today()).sign_ups, 5, 'five sign-ups today');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select lives_ok('select public.note_app_open()', 'a opens the app');
select public.note_app_open();
select public.note_app_open();
reset role;
select is((pg_temp.today()).opened, 1, 'opening it again the same day counts once');
select is((select opened_on from private.last_active where user_id = '00000000-0000-0000-0000-00000000000a'),
  private.berlin_today(), 'a''s last open is today (one date, no history)');
select is((select count(*)::int from private.last_active), 1, 'one row per person');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.note_app_open();
reset role;
select is((pg_temp.today()).opened, 2, 'b opens it: 2');

-- An earlier day in the row doesn't stop today's open from counting.
update private.last_active set opened_on = private.berlin_today() - 1
where user_id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.note_app_open();
reset role;
select is((pg_temp.today()).opened, 3, 'a new day counts again');

select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
set local role authenticated;
select throws_ok('select public.note_app_open()', '42501', null, 'without a login nothing is counted');
reset role;


-- ---------------------------------------------------------------------------
-- At uni
-- ---------------------------------------------------------------------------

select pg_temp.set_status('a', 'at_uni');
select is((pg_temp.today()).at_uni, 1, 'a arrives: 1 at uni today');
select pg_temp.set_status('a', 'at_uni');
update public.presence set note = 'Mensa?' where user_id = '00000000-0000-0000-0000-00000000000a';
select is((pg_temp.today()).at_uni, 1, 'detection refreshing it or a new note doesn''t count again');
select pg_temp.set_status('a', 'not_at_uni');
select pg_temp.set_status('a', 'at_uni');
select is((pg_temp.today()).at_uni, 1, 'leaving and coming back the same day counts once');

select pg_temp.set_status('b', 'at_uni');
select pg_temp.set_status('c', 'hidden');
select pg_temp.set_status('c', 'not_at_uni');
select is((pg_temp.today()).at_uni, 2, 'b at uni too; ghost mode and "not at uni" never count');
select is((select at_uni_on from private.last_active where user_id = '00000000-0000-0000-0000-00000000000c'),
  null, 'c has no day at uni');


-- ---------------------------------------------------------------------------
-- The hourly count
-- ---------------------------------------------------------------------------

-- c opened the app 3 days ago, d 10 days ago and was last at uni 8 days ago.
insert into private.last_active (user_id, opened_on) values
  ('00000000-0000-0000-0000-00000000000c', private.berlin_today() - 3)
on conflict (user_id) do update set opened_on = excluded.opened_on;
insert into private.last_active (user_id, opened_on, at_uni_on) values
  ('00000000-0000-0000-0000-00000000000d', private.berlin_today() - 10, private.berlin_today() - 8);

select private.record_usage();
select is((pg_temp.today()).accounts, (select count(*)::int from public.profiles), 'all accounts');
select is((pg_temp.today()).opened_7d, 3, 'opened in the last 7 days: a, b and c');
select is((pg_temp.today()).opened_28d, 4, 'in the last 28 days: d too');
select is((pg_temp.today()).at_uni_7d, 2, 'at uni in the last 7 days: a and b, not d');
select is((pg_temp.today()).peak_at_uni, 2, 'two at uni right now');
select is((pg_temp.today()).week4_cohort, null, 'no numbers from four weeks ago: retention unknown');
select is((pg_temp.today()).week4_opened, null, '… on both sides');

select pg_temp.set_status('b', 'not_at_uni');
select private.record_usage();
select is((pg_temp.today()).peak_at_uni, 2, 'the peak keeps the highest count of the day');
select is((pg_temp.today()).opened, 3, 'the hourly count leaves the counters alone');

-- Four weeks ago: a and d signed up that day, and someone who deleted their account since.
update auth.users set created_at = ((private.berlin_today() - 28) + time '12:00') at time zone 'Europe/Berlin'
where id in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000d');
update public.profiles set created_at = ((private.berlin_today() - 28) + time '12:00') at time zone 'Europe/Berlin'
where id in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000d');
insert into private.usage_daily (day, sign_ups) values (private.berlin_today() - 28, 3);

select private.record_usage();
select is((pg_temp.today()).week4_cohort, 3, 'three signed up four weeks ago (the deleted account counts as gone)');
select is((pg_temp.today()).week4_opened, 1, 'one of them (a) opened the app this week; d didn''t');

update private.usage_daily set sign_ups = 0 where day = private.berlin_today() - 28;
select private.record_usage();
select is((pg_temp.today()).week4_cohort, 2,
  'never fewer than the accounts from that day that still exist (day the numbers started)');


-- ---------------------------------------------------------------------------
-- Deleting an account
-- ---------------------------------------------------------------------------

delete from auth.users where id = '00000000-0000-0000-0000-00000000000d';
select is((pg_temp.today()).accounts_deleted, 1, 'a deleted account is counted');
select is((select count(*)::int from private.last_active where user_id = '00000000-0000-0000-0000-00000000000d'),
  0, 'and its last active days are deleted with it');


-- ---------------------------------------------------------------------------
-- Plans
-- ---------------------------------------------------------------------------

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
create temp table t_group on commit drop as select * from public.create_group('Lerngruppe');
grant select on t_group to authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.join_group((select invite_code from t_group));
reset role;

-- Two plans that are over (written directly: create_plan only takes plans for today), one with b
-- in, one with b out; and one that is still on.
insert into public.plans (id, group_id, created_by, title, starts_at) overriding system value values
  (9001, (select id from t_group), '00000000-0000-0000-0000-00000000000a', 'Mensa', now() - interval '2 hours'),
  (9002, (select id from t_group), '00000000-0000-0000-0000-00000000000a', 'Library', now() - interval '2 hours'),
  (9003, (select id from t_group), '00000000-0000-0000-0000-00000000000a', 'Coffee', now() + interval '1 hour');
insert into public.plan_answers (plan_id, user_id, answer) values
  (9001, '00000000-0000-0000-0000-00000000000a', 'in'), (9001, '00000000-0000-0000-0000-00000000000b', 'in'),
  (9002, '00000000-0000-0000-0000-00000000000a', 'in'), (9002, '00000000-0000-0000-0000-00000000000b', 'out'),
  (9003, '00000000-0000-0000-0000-00000000000a', 'in'), (9003, '00000000-0000-0000-0000-00000000000b', 'in');

do $$ begin execute (select command from cron.job where jobname = 'delete-expired-plans'); end $$;

select is((select plans from private.usage_daily where day = ((now() - interval '2 hours') at time zone 'Europe/Berlin')::date),
  2, 'the clean-up counts the two plans that are over, on their own day');
select is((select plans_with_two_in from private.usage_daily where day = ((now() - interval '2 hours') at time zone 'Europe/Berlin')::date),
  1, 'one of them got a second "I''m in"');
select is((select array_agg(id order by id) from public.plans), array[9003::bigint],
  'and deletes them; the plan that is still on stays (and isn''t counted yet)');


-- ---------------------------------------------------------------------------
-- Schedule and the weekly view
-- ---------------------------------------------------------------------------

select is((select schedule from cron.job where jobname = 'record-usage'), '59 * * * *',
  'the numbers are read at minute 59 of every hour (so at 23:59 in Germany, summer and winter)');
select is((select count(*)::int from cron.job where jobname = 'delete-expired-plans'), 1,
  'still one plan clean-up job');

select is((select week4_retention_percent from private.usage_weekly where week_of = date_trunc('week', private.berlin_today()::timestamp)::date),
  50::numeric, 'the weekly view works out retention (1 of 2 this week)');

select * from finish();
rollback;
