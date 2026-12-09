-- Campus events (#217): who may read and write what, who sees whom going, the numbers strangers
-- get, and the importer's hourly limit.
-- a is in a group with b and friends with c. d and e are strangers to a; e turned off
-- "Show me in Everyone". z is in no group and has no friends.
begin;
create extension if not exists pgtap with schema extensions;
select plan(49);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local', '{"display_name":"A"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local', '{"display_name":"B"}'),
  ('00000000-0000-0000-0000-00000000000c', 'c@test.local', '{"display_name":"C"}'),
  ('00000000-0000-0000-0000-00000000000d', 'd@test.local', '{"display_name":"D"}'),
  ('00000000-0000-0000-0000-00000000000e', 'e@test.local', '{"display_name":"E"}'),
  ('00000000-0000-0000-0000-000000000009', 'z@test.local', '{"display_name":"Z"}');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- One event for save_events, starting `starts` from now and lasting two hours.
create function pg_temp.ev(uid text, title text, starts interval) returns jsonb language sql as $$
  select jsonb_build_object(
    'source_uid', uid, 'title', title, 'description', 'Bring friends', 'location', 'Building A',
    'url', 'https://example.org/' || uid, 'starts_at', now() + starts,
    'ends_at', now() + starts + interval '2 hours', 'all_day', false);
$$;

-- The event's id, by its calendar uid.
create function pg_temp.event_id(uid text) returns uuid language sql as $$
  select id from public.events where source = 'asta' and source_uid = uid;
$$;

-- Who the caller sees going to an event, as the last letters of their ids, sorted.
create function pg_temp.going_seen(uid text) returns text language sql as $$
  select coalesce(string_agg(right(user_id::text, 1), '' order by user_id), '')
  from public.event_going where event_id = pg_temp.event_id(uid);
$$;

-- The number the caller gets for an event (0 if nobody counts).
create function pg_temp.going_count(uid text) returns integer language sql as $$
  select coalesce((select going from public.event_going_counts() where event_id = pg_temp.event_id(uid)), 0);
$$;

grant execute on function pg_temp.event_id(text) to authenticated;
grant execute on function pg_temp.going_seen(text) to authenticated;
grant execute on function pg_temp.going_count(text) to authenticated;

-- a's group with b, and a's friendship with c. e keeps out of Everyone.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
create temp table t_group on commit drop as select * from public.create_group('Lerngruppe');
grant select on t_group to authenticated, service_role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.join_group((select invite_code from t_group));
reset role;
insert into private.friendships (user_a, user_b, requested_by, status, answered_at) values
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000c',
   '00000000-0000-0000-0000-00000000000a', 'accepted', now());
update public.profiles set counted_on_campus = false where id = '00000000-0000-0000-0000-00000000000e';


-- Who may call what.
select ok(not has_table_privilege('anon', 'public.events', 'select'), 'signed-out visitors cannot read events');
select ok(not has_table_privilege('anon', 'public.event_going', 'select'), 'signed-out visitors cannot read who is going');
select ok(not has_function_privilege('anon', 'public.set_event_going(uuid, boolean)', 'execute')
  and not has_function_privilege('anon', 'public.event_going_counts()', 'execute'),
  'signed-out visitors cannot say they are going or ask for numbers');
select ok(not has_function_privilege('authenticated', 'public.claim_event_import(text)', 'execute')
  and not has_function_privilege('authenticated', 'public.save_events(text, jsonb, timestamptz, timestamptz)', 'execute')
  and not has_function_privilege('authenticated', 'public.fail_event_import(text, text)', 'execute'),
  'the app cannot run the importer''s functions');
select ok(has_function_privilege('service_role', 'public.claim_event_import(text)', 'execute')
  and has_function_privilege('service_role', 'public.save_events(text, jsonb, timestamptz, timestamptz)', 'execute')
  and has_function_privilege('service_role', 'public.fail_event_import(text, text)', 'execute'),
  'the importer (service_role) can');


-- The importer: at most once an hour per source.
set local role service_role;
select is(public.claim_event_import('asta'), true, 'a source that was never read can be read');
select is(public.claim_event_import('asta'), false, 'not again within the hour');
select is(public.claim_event_import('newsletter'), true, 'another source has its own hour');
reset role;
update private.event_imports set started_at = now() - interval '61 minutes' where source = 'asta';
set local role service_role;
select is(public.claim_event_import('asta'), true, 'an hour later it can be read again');

select is(
  public.save_events('asta', jsonb_build_array(
    pg_temp.ev('party', 'Glühwein party', interval '2 hours'),
    pg_temp.ev('talk', 'Founders talk', interval '1 day'),
    pg_temp.ev('sport', 'Football', interval '3 days')
  ), now() - interval '1 day', now() + interval '28 days'),
  3, 'saving three events returns how many the source has in the window');
reset role;
select is((select count(*)::integer from public.events), 3, 'they are stored');
select is((select event_count from private.event_imports where source = 'asta'), 3, 'the run is noted as finished');

-- A second import: the talk was renamed, the football was cancelled, a quiz is new.
set local role service_role;
select is(
  public.save_events('asta', jsonb_build_array(
    pg_temp.ev('party', 'Glühwein party', interval '2 hours'),
    pg_temp.ev('talk', 'Founders talk (moved to H0.16)', interval '1 day'),
    pg_temp.ev('quiz', 'Pub quiz', interval '5 days')
  ), now() - interval '1 day', now() + interval '28 days'),
  3, 'the second import counts three again');
reset role;
select is((select title from public.events where source_uid = 'talk'), 'Founders talk (moved to H0.16)',
  'a known event is updated, not added again');
select ok(pg_temp.event_id('sport') is null, 'an event the calendar no longer has is deleted');
select ok(pg_temp.event_id('quiz') is not null, 'a new one is added');

set local role service_role;
select public.fail_event_import('asta', 'HTTP 503');
reset role;
select is((select error from private.event_imports where source = 'asta'), 'HTTP 503', 'a failed read keeps its reason');

set local role service_role;
select throws_ok($$ select public.save_events('asta', '{"x":1}', now(), now()) $$, '22023', null,
  'events must be a list');
select throws_ok($$ select public.save_events('asta', jsonb_build_array(jsonb_build_object(
    'source_uid', 'evil', 'title', 'Click', 'url', 'javascript:alert(1)',
    'starts_at', now(), 'ends_at', now() + interval '1 hour')), now(), now() + interval '1 day') $$,
  '23514', null, 'only web links are stored');
reset role;


-- Reading events: every signed-in person, nobody can write them.
select pg_temp.act_as('00000000-0000-0000-0000-000000000009');
select is((select count(*)::integer from public.events), 3, 'someone with no group or friend sees every event');
select throws_ok($$ insert into public.events (source, source_uid, title, starts_at, ends_at)
  values ('editor', 'x', 'Fake', now(), now()) $$, '42501', null, 'the app cannot add events');
select throws_ok($$ update public.events set title = 'Cancelled!' $$, '42501', null, 'or change them');


-- "I'm going": a, b, c, d, e and z all go to the party.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select lives_ok($$ select public.set_event_going(pg_temp.event_id('party'), true) $$, 'a says they are going');
select lives_ok($$ select public.set_event_going(pg_temp.event_id('party'), true) $$, 'saying it twice is fine');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.set_event_going(pg_temp.event_id('party'), true);
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select public.set_event_going(pg_temp.event_id('party'), true);
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select public.set_event_going(pg_temp.event_id('party'), true);
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select public.set_event_going(pg_temp.event_id('party'), true);
select pg_temp.act_as('00000000-0000-0000-0000-000000000009');
select public.set_event_going(pg_temp.event_id('party'), true);

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(pg_temp.going_seen('party'), 'abc', 'a sees their group (b) and friend (c) going, by row, and nobody else');
select is(pg_temp.going_count('party'), 5, 'a''s number counts everyone except e, who is not in Everyone');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is(pg_temp.going_seen('party'), 'ab', 'b sees a (same group), not a''s friend c');
select pg_temp.act_as('00000000-0000-0000-0000-000000000009');
select is(pg_temp.going_seen('party'), '9', 'z (no group, no friend) sees only their own answer');
select is(pg_temp.going_count('party'), 5, 'and gets only a number, without e');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select is(pg_temp.going_count('party'), 6, 'e counts themselves');
select is(pg_temp.going_count('talk'), 0, 'nobody going: no number');

select is((public.export_my_data() -> 'events_going' -> 0 ->> 'event'), 'Glühwein party',
  '"Download my data" lists the events you said you''re going to');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(jsonb_array_length(public.export_my_data() -> 'events_going'), 1, 'only your own, not your friends''');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');

select throws_ok($$ insert into public.event_going (event_id, user_id)
  values (pg_temp.event_id('talk'), '00000000-0000-0000-0000-00000000000a') $$, '42501', null,
  'nobody can say someone else is going (no direct writes)');

select pg_temp.act_as('00000000-0000-0000-0000-000000000009');
select public.set_event_going(pg_temp.event_id('party'), false);
select is(pg_temp.going_seen('party'), '', 'taking it back removes the row');
select is(pg_temp.going_count('party'), 4, 'and the number goes down');

-- Events that are over, or don't exist.
reset role;
update public.events set starts_at = now() - interval '3 hours', ends_at = now() - interval '1 hour'
where source_uid = 'quiz';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select throws_ok($$ select public.set_event_going(pg_temp.event_id('quiz'), true) $$, 'P0002', null,
  'nobody can say they''re going to an event that is over');
select throws_ok($$ select public.set_event_going('00000000-0000-0000-0000-000000000000', true) $$, 'P0002', null,
  'or to one that doesn''t exist');

-- Not signed in.
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select throws_ok($$ select public.set_event_going(pg_temp.event_id('party'), true) $$, '42501', null,
  'saying you''re going needs a login');
select throws_ok($$ select * from public.event_going_counts() $$, '42501', null,
  'so does asking for numbers');


-- No history: deleting an event (the nightly job) takes its "going" rows along, and so does
-- deleting an account.
reset role;
select is((select count(*)::integer from cron.job where jobname = 'delete-old-events'), 1,
  'a nightly job deletes events a day after they end');
delete from auth.users where id = '00000000-0000-0000-0000-00000000000d';
select is((select count(*)::integer from public.event_going where user_id = '00000000-0000-0000-0000-00000000000d'), 0,
  'deleting an account deletes their "going" rows');
delete from public.events where source_uid = 'party';
select is((select count(*)::integer from public.event_going), 0, 'deleting an event deletes who was going');

-- A second calendar (#249): TUHH's own events, saved and cleaned up apart from the AStA's.
set local role service_role;
select is(public.claim_event_import('tuhh'), true, 'TUHH''s calendar has its own hour');
select is(
  public.save_events('tuhh', jsonb_build_array(pg_temp.ev('talk', 'Career workshop', interval '2 days')),
    now() - interval '1 day', now() + interval '28 days'),
  1, 'TUHH''s events are saved under their own source');
reset role;
select is((select count(*)::integer from public.events where source_uid = 'talk'), 2,
  'the same id in both calendars is two events');
select is((select count(*)::integer from public.events where source = 'asta'), 2,
  'saving TUHH''s calendar leaves the AStA''s events alone');
select throws_ok($$ insert into public.events (source, source_uid, title, starts_at, ends_at)
  values ('elsewhere', 'x', 'X', now(), now()) $$, '23514', null, 'a source nobody knows is refused');
select pg_temp.act_as('00000000-0000-0000-0000-000000000009');
select is((select array_agg(distinct source order by source) from public.events), array['asta', 'tuhh'],
  'the app sees which calendar each event is from');
reset role;

select * from finish();
rollback;
