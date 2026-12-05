-- Plan notifications (#24): who may trigger them, how often, and who receives them.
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
grant select on t_group to authenticated, service_role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.join_group((select invite_code from t_group));
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select public.create_group('Carol only');

-- alice posts a plan.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
create temp table t_plan on commit drop as
  select public.create_plan((select id from t_group), 'Mensa', now() + interval '20 minutes') as id;
grant select on t_plan to authenticated, service_role;

-- Who may call it.
select ok(not has_function_privilege('authenticated', 'public.claim_plan_notification(bigint, uuid)', 'execute'),
  'the app cannot call it (only Edge Functions can)');
select ok(not has_function_privilege('anon', 'public.claim_plan_notification(bigint, uuid)', 'execute'),
  'anon cannot call it');
select ok(not has_table_privilege('authenticated', 'private.plan_notifications', 'select'),
  'signed-in users cannot read which plans notified');

reset role;
set local role service_role;

-- Someone else can't make alice's plan notify.
select is((select count(*)::int from public.claim_plan_notification((select id from t_plan), '00000000-0000-0000-0000-00000000000b')),
  0, 'only whoever posted the plan can make it notify');

-- alice's call: bob gets it, alice and the stranger carol don't.
create temp table t_claim on commit drop as
  select * from public.claim_plan_notification((select id from t_plan), '00000000-0000-0000-0000-00000000000a');
select is((select recipient_ids from t_claim), array['00000000-0000-0000-0000-00000000000b']::uuid[],
  'the rest of the group is notified, not the poster and not strangers');
select is((select poster_name from t_claim), 'Alice', 'the message names who posted it');
select is((select group_name from t_claim), 'Lerngruppe', 'and the group');
select is((select plan_title from t_claim), 'Mensa', 'and the plan');

select is((select count(*)::int from public.claim_plan_notification((select id from t_plan), '00000000-0000-0000-0000-00000000000a')),
  0, 'a plan notifies only once');
select is((select count(*)::int from public.claim_plan_notification(-1, '00000000-0000-0000-0000-00000000000a')),
  0, 'a plan that does not exist notifies nobody');

-- An old plan can't notify any more.
reset role;
insert into public.plans (group_id, created_by, title, starts_at, created_at)
values ((select id from t_group), '00000000-0000-0000-0000-00000000000a', 'Old', now(), now() - interval '11 minutes');
set local role service_role;
select is((select count(*)::int from public.claim_plan_notification(
    (select id from public.plans where title = 'Old'), '00000000-0000-0000-0000-00000000000a')),
  0, 'only plans posted in the last 10 minutes notify');

-- At most 5 notifying plans per hour: alice has 1, four more work, the sixth doesn't.
reset role;
insert into public.plans (group_id, created_by, title, starts_at)
select (select id from t_group), '00000000-0000-0000-0000-00000000000a', 'Plan ' || n, now() + interval '1 hour'
from generate_series(1, 5) n;
set local role service_role;
select is((select count(*)::int from public.plans p, public.claim_plan_notification(p.id, '00000000-0000-0000-0000-00000000000a')
           where p.title in ('Plan 1', 'Plan 2', 'Plan 3', 'Plan 4')),
  4, 'up to 5 plans an hour notify');
select is((select count(*)::int from public.claim_plan_notification(
    (select id from public.plans where title = 'Plan 5'), '00000000-0000-0000-0000-00000000000a')),
  0, 'the sixth plan in an hour does not');

select * from finish();
rollback;
