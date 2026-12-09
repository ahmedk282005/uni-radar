-- Missed pings (#254): counted by the ping function when nobody could be notified, read by the
-- person themselves, forgotten when notifications go on.
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@test.local', '{"display_name":"Alice"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@test.local',   '{"display_name":"Bob"}');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- Who may call what.
select ok(not has_function_privilege('authenticated', 'public.note_missed_ping(uuid)', 'execute'),
  'the app cannot count missed pings (only Edge Functions can)');
select ok(not has_function_privilege('anon', 'public.my_missed_pings()', 'execute'),
  'signed-out visitors cannot ask');
select ok(has_function_privilege('authenticated', 'public.my_missed_pings()', 'execute'),
  'signed-in people can ask');
select ok(not has_table_privilege('authenticated', 'private.missed_pings', 'select'),
  'the table itself is not readable through the app');

-- Counting.
set local role service_role;
select public.note_missed_ping('00000000-0000-0000-0000-00000000000a');
select public.note_missed_ping('00000000-0000-0000-0000-00000000000a');
select public.note_missed_ping('00000000-0000-0000-0000-00000000000a');
reset role;

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(public.my_missed_pings(), 3, 'alice sees the number of pings she missed');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is(public.my_missed_pings(), 0, 'bob, who missed none, sees 0 (and not alice''s number)');
reset role;

-- A stretch that ended more than 30 days ago starts again.
update private.missed_pings set last_at = now() - interval '31 days', since = now() - interval '40 days';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(public.my_missed_pings(), 0, 'misses older than 30 days are not shown');
reset role;
set local role service_role;
select public.note_missed_ping('00000000-0000-0000-0000-00000000000a');
reset role;
select is((select missed from private.missed_pings), 1, 'and the next miss starts at 1 again');

-- The cap.
update private.missed_pings set missed = 99;
set local role service_role;
select public.note_missed_ping('00000000-0000-0000-0000-00000000000a');
reset role;
select is((select missed from private.missed_pings), 99, 'the number stops at 99');

-- A phone with notifications on: nothing to say any more, and the old count is gone.
insert into private.push_tokens (token, user_id, platform) values
  ('ExponentPushToken[abcdefghijklmnopqrstuv]', '00000000-0000-0000-0000-00000000000a', 'android');
select is((select count(*)::int from private.missed_pings), 0, 'turning notifications on forgets the count');

-- Refreshing the same token later (app start) does not matter, and a later miss counts again
-- only once the phone's token is gone.
set local role service_role;
select public.note_missed_ping('00000000-0000-0000-0000-00000000000a');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(public.my_missed_pings(), 0, 'while any phone has notifications on, nothing is shown');
reset role;
delete from private.push_tokens;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(public.my_missed_pings(), 1, 'after the token is gone the miss shows');
reset role;

-- Deleted with the account.
delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
select is((select count(*)::int from private.missed_pings), 0, 'the number goes with the account');

select * from finish();
rollback;
