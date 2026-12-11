-- Limits on things one account could otherwise repeat without end (#296): feedback, new groups,
-- open plans, and the unused profiles.avatar_url column.
begin;
create extension if not exists pgtap with schema extensions;
select plan(23);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@test.local', '{"display_name":"Alice"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@test.local',   '{"display_name":"Bob"}'),
  ('00000000-0000-0000-0000-00000000000c', 'carol@test.local', '{"display_name":"Carol"}');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- avatar_url ------------------------------------------------------------------------------------
select ok(not has_column_privilege('authenticated', 'public.profiles', 'avatar_url', 'update'),
  'the app can no longer write avatar_url');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select throws_ok(
  $$update public.profiles set avatar_url = repeat('x', 1000000) where id = '00000000-0000-0000-0000-00000000000a'$$,
  '42501', null, 'a megabyte in avatar_url is refused');
select lives_ok(
  $$update public.profiles set display_name = 'Alice B' where id = '00000000-0000-0000-0000-00000000000a'$$,
  'the name can still be changed');
reset role;
select throws_ok(
  $$update public.profiles set avatar_url = 'javascript:alert(1)' where id = '00000000-0000-0000-0000-00000000000a'$$,
  '23514', null, 'even the owner of the database can only put an https address there');
select throws_ok(
  $$update public.profiles set avatar_url = 'https://' || repeat('x', 600) where id = '00000000-0000-0000-0000-00000000000a'$$,
  '23514', null, 'and only a short one');

-- Feedback ----------------------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select lives_ok($$select public.send_feedback('message ' || i, false) from generate_series(1, 5) i$$,
  'five messages with your name in an hour are fine');
select throws_ok($$select public.send_feedback('a sixth one', false)$$, 'UR429', null,
  'the sixth named message in an hour is refused');
select lives_ok($$select public.send_feedback('but anonymous still works', true)$$,
  'the named limit does not block anonymous feedback');

-- Older named messages count for the day limit (20), not the hour limit (5).
reset role;
update public.feedback set created_at = now() - interval '2 hours' where user_id = '00000000-0000-0000-0000-00000000000a';
insert into public.feedback (user_id, message, created_at)
  select '00000000-0000-0000-0000-00000000000a', 'earlier today ' || i, now() - interval '3 hours'
  from generate_series(1, 15) i;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select throws_ok($$select public.send_feedback('the 21st today', false)$$, 'UR429', null,
  'the 21st named message in a day is refused');

-- bob is not affected by alice's limit.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select lives_ok($$select public.send_feedback('hi from bob', false)$$, 'another person can still send');

-- Anonymous feedback: 30 an hour from everyone together.
reset role;
insert into public.feedback (user_id, message) select null, 'anon ' || i from generate_series(1, 29) i;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select throws_ok($$select public.send_feedback('one too many', true)$$, 'UR429', null,
  'the 31st anonymous message in an hour is refused');
select lives_ok($$select public.send_feedback('named still works', false)$$,
  'the anonymous limit does not block feedback with your name');

-- Groups ------------------------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select lives_ok($$select public.create_group('Group ' || i) from generate_series(1, 10) i$$,
  'ten new groups in a day are fine');
select throws_ok($$select public.create_group('Group 11')$$, 'UR429', null,
  'the eleventh new group in a day is refused');
reset role;
update public.groups set created_at = now() - interval '25 hours' where created_by = '00000000-0000-0000-0000-00000000000a';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select lives_ok($$select public.create_group('Next day')$$, 'the next day it works again');

-- Plans -------------------------------------------------------------------------------------------
select lives_ok(
  $$select public.create_plan((select min(id) from public.groups where name = 'Next day'), 'Plan ' || i, now() + interval '1 hour')
    from generate_series(1, 20) i$$,
  'twenty open plans are fine');
select throws_ok(
  $$select public.create_plan((select min(id) from public.groups where name = 'Next day'), 'Plan 21', now() + interval '1 hour')$$,
  'UR429', null, 'the 21st open plan is refused');

-- The limits stay out of other people's way.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select lives_ok($$select public.create_group('Bob''s group')$$, 'another person can still create a group');

-- Blocking (#304): only people you know, so nobody can look up a stranger's name by their id.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select throws_ok($$select public.block_person('00000000-0000-0000-0000-00000000000a')$$, 'P0002', 'Unknown person.',
  'carol, a stranger, cannot block alice by her id');
select is((select count(*)::int from public.my_blocked_people()), 0, 'so her blocked list shows no name');
select throws_ok($$select public.block_person('00000000-0000-0000-0000-0000000000ff')$$, 'P0002', 'Unknown person.',
  'the same answer as for an id that does not exist');
reset role;
insert into public.group_members (group_id, user_id)
  select id, '00000000-0000-0000-0000-00000000000c' from public.groups where name = 'Bob''s group';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select lives_ok($$select public.block_person('00000000-0000-0000-0000-00000000000b')$$,
  'someone in a shared group can still be blocked');
select lives_ok($$select public.block_person('00000000-0000-0000-0000-00000000000b')$$,
  'and blocking twice is harmless');

select * from finish();
rollback;
