-- Everyone on campus (#122) and the campus map's numbers (#125): who appears as an avatar, what a
-- stranger gets back, avatars, and the count per building.
-- a is in a group with b and friends with c. d, e, f, g, h, i are strangers to a.
-- z is in no group and has no friends: everyone else is a stranger to z.
begin;
create extension if not exists pgtap with schema extensions;
select plan(42);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local', '{"display_name":"A"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local', '{"display_name":"B"}'),
  ('00000000-0000-0000-0000-00000000000c', 'c@test.local', '{"display_name":"C"}'),
  ('00000000-0000-0000-0000-00000000000d', 'd@test.local', '{"display_name":"D"}'),
  ('00000000-0000-0000-0000-00000000000e', 'e@test.local', '{"display_name":"E"}'),
  ('00000000-0000-0000-0000-00000000000f', 'f@test.local', '{"display_name":"F"}'),
  ('00000000-0000-0000-0000-000000000001', 'g@test.local', '{"display_name":"G"}'),
  ('00000000-0000-0000-0000-000000000002', 'h@test.local', '{"display_name":"H"}'),
  ('00000000-0000-0000-0000-000000000003', 'i@test.local', '{"display_name":"I"}'),
  ('00000000-0000-0000-0000-000000000009', 'z@test.local', '{"display_name":"Z"}');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- What the app gets for Everyone: the avatars, in the order they come back.
create function pg_temp.strangers() returns text[] language sql as $$
  select coalesce(array_agg(avatar), '{}') from public.everyone_at_uni();
$$;

-- What the campus map gets, as "building:people" in the order it comes back ("-" = no building).
create function pg_temp.map() returns text[] language sql as $$
  select coalesce(array_agg(coalesce(building, '-') || ':' || people), '{}') from public.campus_counts();
$$;

grant execute on function pg_temp.strangers() to authenticated;
grant execute on function pg_temp.map() to authenticated;

-- a's group with b, and a's friendship with c.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
create temp table t_group on commit drop as select * from public.create_group('Lerngruppe');
grant select on t_group to authenticated, service_role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.join_group((select invite_code from t_group));
reset role;
insert into private.friendships (user_a, user_b, requested_by, status, answered_at) values
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000c',
   '00000000-0000-0000-0000-00000000000a', 'accepted', now());

-- Known avatars, so the answers can be compared exactly (as postgres: nobody else can write them).
update private.everyone_avatars set avatar = case right(user_id::text, 1)
  when 'a' then '🦊' when 'b' then '🐼' when 'c' then '🐸' when 'd' then '🐙'
  when 'e' then '🦉' when 'f' then '🐢' when '1' then '🦔' when '2' then '🐝'
  when '3' then '🦋' else '🐧' end;


-- Who may call what.
select ok(not has_function_privilege('anon', 'public.everyone_at_uni()', 'execute'),
  'signed-out visitors cannot ask who is in Everyone');
select ok(not has_function_privilege('anon', 'public.campus_counts()', 'execute'),
  'signed-out visitors cannot ask for the map''s numbers');
select ok(not has_function_privilege('anon', 'public.my_everyone_avatar()', 'execute'),
  'signed-out visitors have no avatar to read');
select ok(not has_function_privilege('anon', 'public.set_my_everyone_avatar(text)', 'execute'),
  'signed-out visitors cannot set an avatar');
select ok(has_function_privilege('authenticated', 'public.everyone_at_uni()', 'execute')
  and has_function_privilege('authenticated', 'public.campus_counts()', 'execute')
  and has_function_privilege('authenticated', 'public.my_everyone_avatar()', 'execute')
  and has_function_privilege('authenticated', 'public.set_my_everyone_avatar(text)', 'execute'),
  'signed-in people can call all four');
select ok(not has_table_privilege('authenticated', 'private.everyone_avatars', 'select')
  and not has_table_privilege('authenticated', 'private.everyone_avatars', 'update'),
  'nobody can read or write the avatar table directly');
select ok(not has_function_privilege('authenticated', 'private.random_everyone_avatar()', 'execute')
  and not has_function_privilege('authenticated', 'private.give_everyone_avatar()', 'execute'),
  'the helpers are only for the database itself');

-- A stranger only ever gets the avatar: the function has exactly one column.
select is((select proargnames from pg_proc where oid = 'public.everyone_at_uni()'::regprocedure),
  array['avatar'], 'Everyone hands out one column: the avatar (no id, name, time or building)');
select is((select proargnames from pg_proc where oid = 'public.campus_counts()'::regprocedure),
  array['building', 'people'], 'the map gets a building and a number, nothing else');

-- Avatars at sign-up.
select is((select count(*)::integer from private.everyone_avatars), (select count(*)::integer from public.profiles),
  'everyone has an avatar');
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000008', 'new@test.local', '{"display_name":"New"}');
select ok((select avatar = any (private.everyone_avatar_choices()) from private.everyone_avatars
  where user_id = '00000000-0000-0000-0000-000000000008'), 'someone new gets a random avatar from the list');
select is((select count(distinct avatar)::integer from (
    select private.random_everyone_avatar() as avatar from generate_series(1, 400)
  ) as picks where avatar = any (private.everyone_avatar_choices())), 36,
  'random picks come from the whole list of 36 and nothing else');


-- Nobody at uni yet.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(pg_temp.strangers(), '{}'::text[], 'nobody at uni: Everyone is empty');
select is(pg_temp.map(), '{}'::text[], 'nobody at uni: the map has no numbers');

-- Everyone arrives except i.
reset role;
update public.presence set status = 'at_uni' where right(user_id::text, 1) in ('a', 'b', 'c', 'd', 'e', 'f', '1', '2', '9');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(pg_temp.strangers(), array['🐙', '🐝', '🐢', '🐧', '🦉', '🦔'],
  'a gets the strangers at uni as avatars, sorted by the avatars'' code points (not by arrival); not a, b (group) or c (friend)');

select pg_temp.act_as('00000000-0000-0000-0000-000000000009');
select is(cardinality(pg_temp.strangers()), 8, 'z, who knows nobody, gets everyone else at uni');
select ok(not ('🐧' = any (pg_temp.strangers())), 'nobody gets their own avatar back');

-- Ghost mode leaves Everyone.
reset role;
update public.presence set status = 'hidden' where user_id = '00000000-0000-0000-0000-00000000000f';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select ok(not ('🐢' = any (pg_temp.strangers())), 'ghost mode is never in Everyone');

-- A stale "at uni" (no refresh for 12 hours) leaves it too.
reset role;
alter table public.presence disable trigger user;
update public.presence set updated_at = now() - interval '13 hours' where user_id = '00000000-0000-0000-0000-000000000001';
alter table public.presence enable trigger user;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select ok(not ('🦔' = any (pg_temp.strangers())), 'a stale status is not in Everyone');

-- h turns off "Show me in Everyone".
select pg_temp.act_as('00000000-0000-0000-0000-000000000002');
update public.profiles set counted_on_campus = false where id = '00000000-0000-0000-0000-000000000002';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select ok(not ('🐝' = any (pg_temp.strangers())), 'someone who turned the switch off is not in Everyone');
select is(pg_temp.strangers(), array['🐙', '🐧', '🦉'], 'a now gets d, e and z');

-- b (a's group) turns the switch off: strangers can't see b, but a still sees b by name on the
-- radar through the usual policies, which this function leaves alone.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
update public.profiles set counted_on_campus = false where id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.act_as('00000000-0000-0000-0000-000000000009');
select ok(not ('🐼' = any (pg_temp.strangers())), 'strangers don''t see someone who left Everyone');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is((select status from public.presence where user_id = '00000000-0000-0000-0000-00000000000b'), 'at_uni',
  'people in your groups still see them as before');

-- A friendship ending turns c into a stranger for a: c then appears as an avatar.
reset role;
update private.friendships set status = 'declined'
  where user_a = '00000000-0000-0000-0000-00000000000a' and user_b = '00000000-0000-0000-0000-00000000000c';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select ok('🐸' = any (pg_temp.strangers()), 'someone you no longer know appears as their avatar');


-- Your own avatar.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select is(public.my_everyone_avatar(), '🐙', 'you can read your own avatar');
select is(public.set_my_everyone_avatar('🐳'), '🐳', 'and change it to one from the list');
select is(public.my_everyone_avatar(), '🐳', 'the new one is kept');
select pg_temp.act_as('00000000-0000-0000-0000-000000000009');
select ok('🐳' = any (pg_temp.strangers()) and not ('🐙' = any (pg_temp.strangers())),
  'strangers see the new avatar');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select throws_ok($$ select public.set_my_everyone_avatar('Dave') $$, '22023',
  'Pick one of the avatars in the list.', 'no free text: a name is refused');
select throws_ok($$ select public.set_my_everyone_avatar('💩') $$, '22023',
  'Pick one of the avatars in the list.', 'an emoji that isn''t on the list is refused');
select throws_ok($$ select public.set_my_everyone_avatar(null) $$, '22023',
  'Pick one of the avatars in the list.', 'no avatar at all is refused');
select is(public.my_everyone_avatar(), '🐳', 'a refused change keeps the old avatar');
select throws_ok($$ update private.everyone_avatars set avatar = '🐶' $$, '42501', null,
  'nobody can change avatars directly, their own or anyone else''s');
reset role;
select is((select avatar from private.everyone_avatars where user_id = '00000000-0000-0000-0000-00000000000e'), '🦉',
  'e''s avatar is untouched');


-- The campus map. a at the Mensa (I), d and e in H, z sends a building the app doesn't know.
reset role;
update public.presence set building = 'I' where user_id = '00000000-0000-0000-0000-00000000000a';
update public.presence set building = 'H' where right(user_id::text, 1) in ('d', 'e');
update public.presence set building = 'Hello everyone' where user_id = '00000000-0000-0000-0000-000000000009';
select pg_temp.act_as('00000000-0000-0000-0000-000000000009');
-- At uni and in Everyone: a (I), c, d (H), e (H), z (unknown text). b and h switched off,
-- f ghost, g stale, i not at uni.
select is(pg_temp.map(), array['H:2', 'I:1', '-:2'], 'one number per building, the rest "somewhere on campus"');
select ok(not exists (select 1 from public.campus_counts() where building = 'Hello everyone'),
  'text that isn''t a building id never reaches anyone');
select is((select sum(people)::integer from public.campus_counts()), public.campus_count(),
  'the map adds up to the campus number');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(pg_temp.map(), array['H:2', 'I:1', '-:2'], 'the same numbers for everyone');

-- A building in ghost mode isn't possible (the presence check clears it), and leaving Everyone
-- takes your building off the map too.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
update public.profiles set counted_on_campus = false where id = '00000000-0000-0000-0000-00000000000e';
select is(pg_temp.map(), array['H:1', 'I:1', '-:2'], 'switched off: not on the map either');

-- Without a login (no user in the token) everything refuses, even for the signed-in role.
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select throws_ok('select * from public.everyone_at_uni()', '42501', 'You must be signed in.',
  'Everyone needs a signed-in person');
select throws_ok('select * from public.campus_counts()', '42501', 'You must be signed in.',
  'the map needs a signed-in person');

-- Deleting an account takes the avatar with it.
reset role;
delete from auth.users where id = '00000000-0000-0000-0000-00000000000d';
select is((select count(*)::integer from private.everyone_avatars where user_id = '00000000-0000-0000-0000-00000000000d'), 0,
  'a deleted account leaves no avatar behind');

select * from finish();
rollback;
