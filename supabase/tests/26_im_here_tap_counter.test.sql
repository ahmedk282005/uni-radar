-- The "I'm here" tap counter: who may add, the 1-5 taps per call, the shared limit per minute,
-- who may read the total, and that it keeps nothing about who tapped.
-- a is at uni and in Everyone; b is at uni with "Show me in Everyone" off; c is hidden (ghost);
-- e is not at uni.
begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local', '{"display_name":"A"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local', '{"display_name":"B"}'),
  ('00000000-0000-0000-0000-00000000000c', 'c@test.local', '{"display_name":"C"}'),
  ('00000000-0000-0000-0000-00000000000e', 'e@test.local', '{"display_name":"E"}');

update public.presence set status = 'at_uni'
where user_id in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b');
update public.presence set status = 'hidden' where user_id = '00000000-0000-0000-0000-00000000000c';
update public.profiles set counted_on_campus = false where id = '00000000-0000-0000-0000-00000000000b';

-- Start from a known total, whatever an earlier test left.
update private.im_here_taps set total = 100, day = (now() at time zone 'Europe/Berlin')::date, minute = date_trunc('minute', now()), minute_taps = 0;

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- Adding.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(public.add_im_here_taps(3), 103::bigint, 'someone at uni in Everyone adds taps and gets the new total');
select throws_ok('select public.add_im_here_taps(0)', '22023', null, 'zero taps are refused');
select throws_ok('select public.add_im_here_taps(6)', '22023', null, 'more than a phone bundles (5) is refused');
select throws_ok('select public.add_im_here_taps(null)', '22023', null, 'no number is refused');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select throws_ok('select public.add_im_here_taps(1)', '42501', null, 'someone who left Everyone cannot add');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select throws_ok('select public.add_im_here_taps(1)', '42501', null, 'someone in ghost mode cannot add');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select throws_ok('select public.add_im_here_taps(1)', '42501', null, 'someone not at uni cannot add');

-- Reading.
select is(public.im_here_tap_total(), 103::bigint, 'anyone signed in sees the total, at uni or not');
select throws_ok('select * from private.im_here_taps', '42501', null, 'the table itself stays closed');
reset role;
set local role anon;
select throws_ok('select public.im_here_tap_total()', '42501', null, 'signed-out visitors cannot read the total');
select throws_ok('select public.add_im_here_taps(1)', '42501', null, 'signed-out visitors cannot add');
reset role;

-- The shared limit: 3,000 taps a minute from everyone together.
update private.im_here_taps set minute_taps = 2998;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(public.add_im_here_taps(5), 103::bigint, 'taps beyond the minute''s 3,000 are not counted');
select is(public.add_im_here_taps(2), 105::bigint, 'taps that still fit this minute are');
select is(public.add_im_here_taps(1), 105::bigint, 'a full minute counts nothing more');
reset role;
update private.im_here_taps set minute = date_trunc('minute', now()) - interval '1 minute';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(public.add_im_here_taps(4), 109::bigint, 'the next minute starts counting again');
reset role;
select is((select minute_taps from private.im_here_taps), 4, 'and its count starts from the new taps');

-- Nothing about who tapped is kept: one row, no user column.
select is_empty($$
  select column_name from information_schema.columns
  where table_schema = 'private' and table_name = 'im_here_taps'
    and column_name not in ('id', 'total', 'minute', 'minute_taps', 'day')
$$, 'the counter has no column that could say who tapped');

-- A new day (Europe/Berlin) starts from 0: yesterday's total reads as 0 and the first tap of the
-- day counts from 1, not on top of yesterday.
update private.im_here_taps
set total = 500, day = (now() at time zone 'Europe/Berlin')::date - 1,
    minute = date_trunc('minute', now()) - interval '1 minute', minute_taps = 0;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(public.im_here_tap_total(), 0::bigint, 'yesterday''s total reads as 0 today');
select is(public.add_im_here_taps(2), 2::bigint, 'the first taps of a new day count from 0');
select is(public.im_here_tap_total(), 2::bigint, 'and the total shows today''s taps');
reset role;
select is((select day from private.im_here_taps), (now() at time zone 'Europe/Berlin')::date, 'the row remembers today as its day');

select * from finish();
rollback;
