-- The campus number (#100): who is counted, how it's rounded, and who may ask.
-- Six people (a–f) who may be at uni; g is a stranger in no group, who must get the same number.
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local', '{"display_name":"A"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local', '{"display_name":"B"}'),
  ('00000000-0000-0000-0000-00000000000c', 'c@test.local', '{"display_name":"C"}'),
  ('00000000-0000-0000-0000-00000000000d', 'd@test.local', '{"display_name":"D"}'),
  ('00000000-0000-0000-0000-00000000000e', 'e@test.local', '{"display_name":"E"}'),
  ('00000000-0000-0000-0000-00000000000f', 'f@test.local', '{"display_name":"F"}'),
  ('00000000-0000-0000-0000-000000000009', 'g@test.local', '{"display_name":"G"}');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- What the app gets, as one text: "none", "few" or "number 5".
create function pg_temp.campus() returns text language sql as $$
  select bucket || coalesce(' ' || people, '') from public.campus_count();
$$;
grant execute on function pg_temp.campus() to authenticated;

-- Puts the people whose id ends in one of these letters at uni.
create function pg_temp.at_uni(variadic letters text[]) returns void language sql as $$
  update public.presence set status = 'at_uni'
  where right(user_id::text, 1) = any (letters);
$$;

select ok(not has_function_privilege('anon', 'public.campus_count()', 'execute'),
  'signed-out visitors cannot ask for the number');
select ok(has_function_privilege('authenticated', 'public.campus_count()', 'execute'),
  'signed-in people can');
select ok((select bool_and(counted_on_campus) from public.profiles), 'everyone is counted unless they turn it off');

select pg_temp.act_as('00000000-0000-0000-0000-000000000009');
select is(pg_temp.campus(), 'none', 'nobody at uni: none, and no number');

reset role;
select pg_temp.at_uni('a');
select pg_temp.act_as('00000000-0000-0000-0000-000000000009');
select is(pg_temp.campus(), 'few', 'one person at uni is only "a few"');

reset role;
select pg_temp.at_uni('b', 'c', 'd');
select pg_temp.act_as('00000000-0000-0000-0000-000000000009');
select is(pg_temp.campus(), 'few', 'four people are still "a few": the exact small number never leaves the database');

reset role;
select pg_temp.at_uni('e');
select pg_temp.act_as('00000000-0000-0000-0000-000000000009');
select is(pg_temp.campus(), 'number 5', 'from five on, the number itself');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(pg_temp.campus(), 'number 5', 'the same number for someone who is counted themselves');

-- f is in ghost mode: never counted.
reset role;
update public.presence set status = 'hidden' where user_id = '00000000-0000-0000-0000-00000000000f';
select pg_temp.act_as('00000000-0000-0000-0000-000000000009');
select is(pg_temp.campus(), 'number 5', 'ghost mode is never counted');

-- e goes into ghost mode too: down to four, so "a few" again.
reset role;
update public.presence set status = 'hidden' where user_id = '00000000-0000-0000-0000-00000000000e';
select pg_temp.act_as('00000000-0000-0000-0000-000000000009');
select is(pg_temp.campus(), 'few', 'someone going into ghost mode drops out of the number');

-- Back to five, then d's status goes stale (no refresh for 12 hours, like on the radar).
reset role;
select pg_temp.at_uni('e');
alter table public.presence disable trigger user;
update public.presence set updated_at = now() - interval '13 hours' where user_id = '00000000-0000-0000-0000-00000000000d';
alter table public.presence enable trigger user;
select pg_temp.act_as('00000000-0000-0000-0000-000000000009');
select is(pg_temp.campus(), 'few', 'a stale "at uni" is not counted');

-- d is back (fresh), then c turns the switch off.
reset role;
update public.presence set status = 'at_uni' where user_id = '00000000-0000-0000-0000-00000000000d';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
update public.profiles set counted_on_campus = false where id = '00000000-0000-0000-0000-00000000000c';
reset role;
select is((select counted_on_campus from public.profiles where id = '00000000-0000-0000-0000-00000000000c'), false,
  'you can turn your own switch off');
select pg_temp.act_as('00000000-0000-0000-0000-000000000009');
select is(pg_temp.campus(), 'few', 'someone who turned the switch off is not counted');

-- Nobody can switch someone else off.
select pg_temp.act_as('00000000-0000-0000-0000-000000000009');
update public.profiles set counted_on_campus = false where id = '00000000-0000-0000-0000-00000000000a';
reset role;
select is((select counted_on_campus from public.profiles where id = '00000000-0000-0000-0000-00000000000a'), true,
  'you cannot change anyone else''s switch');

-- Turning it back on counts you again.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
update public.profiles set counted_on_campus = true where id = '00000000-0000-0000-0000-00000000000c';
select is(pg_temp.campus(), 'number 5', 'turning the switch back on counts you again');

-- Without a login (no user in the token) it refuses, even for the signed-in role.
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select throws_ok('select public.campus_count()', '42501', 'You must be signed in.',
  'it needs a signed-in person');

-- Nothing about anyone is stored: the function only reads presence.
reset role;
select is((select count(*)::integer from information_schema.tables
  where table_schema in ('public', 'private') and table_name like '%campus%'), 0,
  'no table keeps the number (no history)');

select * from finish();
rollback;
