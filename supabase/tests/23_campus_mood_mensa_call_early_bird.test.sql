-- Campus mood (#283), Mensa call (#285) and early bird (#284): who may do what, counts only, today
-- only, Everyone only, and the early bird's name never reaching strangers.
-- a and b share a group; c is a stranger to both. d has "Show me in Everyone" off.
begin;
create extension if not exists pgtap with schema extensions;
select plan(39);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local', '{"display_name":"A"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local', '{"display_name":"B"}'),
  ('00000000-0000-0000-0000-00000000000c', 'c@test.local', '{"display_name":"C"}'),
  ('00000000-0000-0000-0000-00000000000d', 'd@test.local', '{"display_name":"D"}');
update public.profiles set counted_on_campus = false where right(id::text, 1) = 'd';

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;
create function pg_temp.moods() returns text[] language sql as $$
  select coalesce(array_agg(mood || ':' || people || case when mine then '*' else '' end), '{}') from public.campus_moods_today();
$$;
create function pg_temp.calls() returns text[] language sql as $$
  select coalesce(array_agg(slot || ':' || people || case when mine then '*' else '' end), '{}') from public.mensa_calls_today();
$$;
create function pg_temp.bird() returns uuid language sql as $$
  select user_id from public.early_bird_today();
$$;
grant execute on function pg_temp.moods() to authenticated;
grant execute on function pg_temp.calls() to authenticated;
grant execute on function pg_temp.bird() to authenticated;

-- a's group with b.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
create temp table t_group on commit drop as select * from public.create_group('Lerngruppe');
grant select on t_group to authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.join_group((select invite_code from t_group));
reset role;

-- Who may call what.
select ok(not has_function_privilege('anon', 'public.set_my_campus_mood(text)', 'execute'), 'signed-out visitors cannot set a mood');
select ok(not has_function_privilege('anon', 'public.campus_moods_today()', 'execute'), 'signed-out visitors cannot read moods');
select ok(not has_function_privilege('anon', 'public.set_my_mensa_call(text)', 'execute'), 'signed-out visitors cannot call Mensa');
select ok(not has_function_privilege('anon', 'public.mensa_calls_today()', 'execute'), 'signed-out visitors cannot read Mensa calls');
select ok(not has_function_privilege('anon', 'public.early_bird_today()', 'execute'), 'signed-out visitors cannot ask for the early bird');
select ok(not has_table_privilege('authenticated', 'private.day_moods', 'select'), 'nobody reads the mood rows directly');
select ok(not has_table_privilege('authenticated', 'private.mensa_calls', 'select'), 'nobody reads the Mensa call rows directly');

-- ---------------------------------------------------------------- Campus mood
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(public.set_my_campus_mood('☕'), '☕', 'a picks coffee');
select throws_ok($$select public.set_my_campus_mood('hello')$$, '22023', null, 'only moods from the list');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.set_my_campus_mood('☕');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select public.set_my_campus_mood('😵');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select public.set_my_campus_mood('😵');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is(pg_temp.moods(), array['☕:2', '😵:1*'], 'counts only, in list order, own mood marked; d (out of Everyone) not counted');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select is(pg_temp.moods(), array['☕:2', '😵:2*'], 'someone out of Everyone still sees their own pick counted');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(public.set_my_campus_mood('📚'), '📚', 'changing your mood replaces it');
select is(pg_temp.moods(), array['☕:1', '📚:1*', '😵:1'], 'one mood per person');
select is(public.set_my_campus_mood(null), null, 'null clears your mood');
select is(pg_temp.moods(), array['☕:1', '😵:1'], 'a cleared mood is gone');
reset role;
select is((select count(*)::integer from private.day_moods), 3, 'one row per person, nothing more');

-- Yesterday's moods don't count and go away at the next save.
update private.day_moods set day = private.berlin_today() - 1 where user_id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is(pg_temp.moods(), array['😵:1*'], 'yesterday''s mood is not counted');
select public.set_my_campus_mood('😎');
reset role;
select ok(not exists (select 1 from private.day_moods where day < private.berlin_today()), 'yesterday''s moods are deleted');

-- ---------------------------------------------------------------- Mensa call
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(public.set_my_mensa_call('12:00'), '12:00', 'a wants Mensa at 12');
select throws_ok($$select public.set_my_mensa_call('15:00')$$, '22023', null, 'only times from the list');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.set_my_mensa_call('12:00');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select public.set_my_mensa_call('13:00');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select public.set_my_mensa_call('12:00');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is(pg_temp.calls(), array['12:00:2', '13:00:1*'], 'counts per time, own marked, d not counted');
select is(public.set_my_mensa_call('12:00'), '12:00', 'changing your time replaces it');
select is(pg_temp.calls(), array['12:00:3*'], 'one time per person');
select is(public.set_my_mensa_call(null), null, 'null takes it back');
select is(pg_temp.calls(), array['12:00:2'], 'a taken-back call is gone');
reset role;
update private.mensa_calls set day = private.berlin_today() - 1;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(pg_temp.calls(), '{}'::text[], 'yesterday''s calls are not counted');
select public.set_my_mensa_call('11:30');
reset role;
select is((select count(*)::integer from private.mensa_calls), 1, 'yesterday''s calls are deleted at the next save');

-- ---------------------------------------------------------------- Early bird
-- c arrived first, then a, then b. d (out of Everyone) arrived before everybody.
alter table public.presence disable trigger user;
update public.presence set status = 'at_uni', updated_at = now(), status_since = case right(user_id::text, 1)
  when 'd' then date_trunc('day', now() at time zone 'Europe/Berlin') at time zone 'Europe/Berlin' + interval '6 hours'
  when 'c' then date_trunc('day', now() at time zone 'Europe/Berlin') at time zone 'Europe/Berlin' + interval '7 hours'
  when 'a' then date_trunc('day', now() at time zone 'Europe/Berlin') at time zone 'Europe/Berlin' + interval '8 hours'
  else date_trunc('day', now() at time zone 'Europe/Berlin') at time zone 'Europe/Berlin' + interval '9 hours' end;
alter table public.presence enable trigger user;

-- The answer depends on the time of day (crown until noon), so the tests check both halves.
create function pg_temp.morning() returns boolean language sql as $$
  select (now() at time zone 'Europe/Berlin')::time < time '12:00';
$$;
grant execute on function pg_temp.morning() to authenticated;

select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is(pg_temp.bird(), case when pg_temp.morning() then '00000000-0000-0000-0000-00000000000c'::uuid end,
  'the early bird (in the morning) learns they are it; d, out of Everyone, is skipped');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(pg_temp.bird(), null, 'a stranger never learns who the early bird is');

-- Arrivals before 07:00 don't count (owner, Dec 14): d, at uni since 06:00, joins Everyone and is
-- still not the early bird; c (07:00 sharp) stays it.
reset role;
update public.profiles set counted_on_campus = true where right(id::text, 1) = 'd';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is(pg_temp.bird(), case when pg_temp.morning() then '00000000-0000-0000-0000-00000000000c'::uuid end,
  'someone at uni since before 07:00 is never the early bird');
reset role;
update public.profiles set counted_on_campus = false where right(id::text, 1) = 'd';

-- c goes into ghost mode: a is now the longest at uni.
reset role;
alter table public.presence disable trigger user;
update public.presence set status = 'hidden' where right(user_id::text, 1) = 'c';
alter table public.presence enable trigger user;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is(pg_temp.bird(), case when pg_temp.morning() then '00000000-0000-0000-0000-00000000000a'::uuid end,
  'ghost mode is never the early bird; b sees a, who is in their group');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(pg_temp.bird(), case when pg_temp.morning() then '00000000-0000-0000-0000-00000000000a'::uuid end, 'a sees their own crown');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select is(pg_temp.bird(), null, 'd, a stranger to a, gets nothing');

-- Arrived yesterday and never left: not today's early bird.
reset role;
alter table public.presence disable trigger user;
update public.presence set status_since = now() - interval '30 hours' where right(user_id::text, 1) = 'a';
alter table public.presence enable trigger user;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is(pg_temp.bird(), case when pg_temp.morning() then '00000000-0000-0000-0000-00000000000b'::uuid end,
  'only arrivals from today count');
-- A stale status (older than 12 h) doesn't count either.
reset role;
alter table public.presence disable trigger user;
update public.presence set updated_at = now() - interval '13 hours' where right(user_id::text, 1) = 'b';
alter table public.presence enable trigger user;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is(pg_temp.bird(), null, 'a stale status is never the early bird');

-- ---------------------------------------------------------------- Data export
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(public.export_my_data() -> 'mensa_call_today' ->> 'time', '11:30', 'the export has today''s Mensa call');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is(public.export_my_data() -> 'campus_mood_today' ->> 'mood', '😎', 'the export has today''s mood');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is(public.export_my_data() -> 'campus_mood_today', 'null'::jsonb, 'no mood: nothing in the export');

reset role;
delete from auth.users where id = '00000000-0000-0000-0000-00000000000c';
select ok(not exists (select 1 from private.day_moods where user_id = '00000000-0000-0000-0000-00000000000c'),
  'a deleted account takes its mood with it');

select * from finish();
rollback;
