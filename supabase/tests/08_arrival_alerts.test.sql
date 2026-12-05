-- "Tell me when X arrives" (#25): who may follow whom, and when an arrival notifies.
-- alice and bob share a group; carol is in a group of her own (a stranger to them).
begin;
create extension if not exists pgtap with schema extensions;
select plan(30);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@test.local', '{"display_name":"Alice"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@test.local',   '{"display_name":"Bob"}'),
  ('00000000-0000-0000-0000-00000000000c', 'carol@test.local', '{"display_name":"Carol"}');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- alice's status, as the app sets it.
create function pg_temp.alice_status(new_status text) returns void language sql as $$
  update public.presence set status = new_status where user_id = '00000000-0000-0000-0000-00000000000a';
$$;

-- How many arrivals an Edge Function would send now.
create function pg_temp.claims() returns integer language sql as $$
  select count(*)::int from public.claim_arrival_notifications();
$$;

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
create temp table t_group on commit drop as select * from public.create_group('Lerngruppe');
grant select on t_group to authenticated, service_role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.join_group((select invite_code from t_group));
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select public.create_group('Carol only');

-- Who may call what.
reset role;
select ok(not has_function_privilege('authenticated', 'public.claim_arrival_notifications()', 'execute'),
  'the app cannot claim arrivals (only Edge Functions can)');
select ok(not has_function_privilege('anon', 'public.set_arrival_alert(uuid, boolean)', 'execute'),
  'anon cannot follow anyone');
select ok(not has_table_privilege('authenticated', 'private.arrivals', 'select'),
  'signed-in users cannot read arrivals');
select ok(not has_table_privilege('authenticated', 'public.arrival_alerts', 'insert'),
  'follows are only written through set_arrival_alert');

-- Following needs the friend's OK and a shared group.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select throws_ok($$ select public.set_arrival_alert('00000000-0000-0000-0000-00000000000a', true) $$,
  '42501', null, 'nobody can follow alice before she allows it');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
update public.profiles set arrival_alerts_allowed = true where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
update public.profiles set arrival_alerts_allowed = true where id = '00000000-0000-0000-0000-00000000000a';
select lives_ok($$ select public.set_arrival_alert('00000000-0000-0000-0000-00000000000a', true) $$,
  'bob can follow alice once she allows it');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select throws_ok($$ select public.set_arrival_alert('00000000-0000-0000-0000-00000000000a', true) $$,
  '42501', null, 'a stranger cannot follow alice');
select is((select count(*)::int from public.arrival_alerts), 0, 'a stranger sees no follows');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.arrival_alerts where friend_id = '00000000-0000-0000-0000-00000000000a'),
  1, 'bob sees whom he follows');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is((select follower_id from public.arrival_alerts), '00000000-0000-0000-0000-00000000000b'::uuid,
  'alice sees who follows her');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
update public.profiles set arrival_alerts_allowed = false where id = '00000000-0000-0000-0000-00000000000a';
reset role;
select is((select arrival_alerts_allowed from public.profiles where id = '00000000-0000-0000-0000-00000000000a'),
  true, 'only alice can change whether she allows it');

-- alice keeps bob out: his follow ends, and he sees the same as when her switch is off.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.people_i_may_follow() p where p = '00000000-0000-0000-0000-00000000000a'),
  1, 'bob may follow alice before she blocks him');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select throws_ok($$ select public.set_arrival_block('00000000-0000-0000-0000-00000000000c', true) $$,
  '42501', null, 'alice can only block people in her groups');
select public.set_arrival_block('00000000-0000-0000-0000-00000000000b', true);
select is((select count(*)::int from public.arrival_alerts), 0, 'blocking ends the follow');
select is((select count(*)::int from public.arrival_alert_blocks), 1, 'alice sees whom she blocks');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.arrival_alert_blocks), 0, 'bob cannot see that he is blocked');
select is((select count(*)::int from public.people_i_may_follow()), 0, 'bob no longer may follow alice');
select throws_ok($$ select public.set_arrival_alert('00000000-0000-0000-0000-00000000000a', true) $$,
  '42501', 'This friend has not allowed arrival notifications.', 'bob gets the same answer as when her switch is off');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.set_arrival_block('00000000-0000-0000-0000-00000000000b', false);
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select lives_ok($$ select public.set_arrival_alert('00000000-0000-0000-0000-00000000000a', true) $$,
  'once unblocked, bob can follow again');

-- alice arrives: bob is told, once.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.alice_status('at_uni');
reset role;
set local role service_role;
create temp table t_claim on commit drop as select * from public.claim_arrival_notifications();
select is((select recipient_ids from t_claim), array['00000000-0000-0000-0000-00000000000b']::uuid[],
  'an arrival notifies the followers');
select is((select arriver_name from t_claim), 'Alice', 'and names who arrived');
select is(pg_temp.claims(), 0, 'each arrival notifies once');

-- Leaving and coming back soon after: no second notification.
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.alice_status('not_at_uni');
select pg_temp.alice_status('at_uni');
reset role;
set local role service_role;
select is(pg_temp.claims(), 0, 'no second notification within 2 hours');

-- Two hours later it works again.
reset role;
update private.arrivals set last_notified_at = now() - interval '3 hours';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.alice_status('not_at_uni');
select pg_temp.alice_status('at_uni');
reset role;
set local role service_role;
select is(pg_temp.claims(), 1, 'a new arrival after 2 hours notifies again');

-- Ghost mode right after arriving: nobody is told.
reset role;
update private.arrivals set last_notified_at = now() - interval '3 hours';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.alice_status('not_at_uni');
select pg_temp.alice_status('at_uni');
select pg_temp.alice_status('hidden');
reset role;
set local role service_role;
select is(pg_temp.claims(), 0, 'going ghost before anyone was told cancels it');

-- Leaving ghost mode is not an arrival.
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.alice_status('at_uni');
reset role;
set local role service_role;
select is(pg_temp.claims(), 0, 'leaving ghost mode at uni does not notify');

-- An arrival nobody dealt with for 10 minutes is dropped (the news is stale).
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.alice_status('not_at_uni');
select pg_temp.alice_status('at_uni');
reset role;
update private.arrivals set arrived_at = now() - interval '11 minutes';
set local role service_role;
select is(pg_temp.claims(), 0, 'arrivals older than 10 minutes are not sent');

-- bob leaves the group: he isn't told any more.
reset role;
update private.arrivals set arrived_at = now(), pending = true;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.leave_group((select id from t_group));
reset role;
set local role service_role;
select is(pg_temp.claims(), 0, 'followers who left the group are not told');

-- alice stops allowing it: bob's follow is gone.
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
update public.profiles set arrival_alerts_allowed = false where id = '00000000-0000-0000-0000-00000000000a';
reset role;
select is((select count(*)::int from public.arrival_alerts), 0, 'turning it off removes all followers');

-- bob can always stop following (even when he can't start).
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select lives_ok($$ select public.set_arrival_alert('00000000-0000-0000-0000-00000000000a', false) $$,
  'unfollowing always works');

select * from finish();
rollback;
