-- Quick pings (#26): who may ping whom, and how often.
-- alice and bob share a group; carol is in a group of her own (a stranger to them).
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@test.local', '{"display_name":"Alice"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@test.local',   '{"display_name":"Bob"}'),
  ('00000000-0000-0000-0000-00000000000c', 'carol@test.local', '{"display_name":"Carol"}');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- What claim_ping answers for alice pinging someone.
create function pg_temp.alice_pings(recipient uuid) returns text language sql as $$
  select result from public.claim_ping('00000000-0000-0000-0000-00000000000a', recipient);
$$;

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
create temp table t_group on commit drop as select * from public.create_group('Lerngruppe');
grant select on t_group to authenticated, service_role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.join_group((select invite_code from t_group));
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select public.create_group('Carol only');
update public.presence set status = 'at_uni' where user_id = '00000000-0000-0000-0000-00000000000c';

reset role;
select ok(not has_function_privilege('authenticated', 'public.claim_ping(uuid, uuid)', 'execute'),
  'the app cannot call it (only Edge Functions can)');
select ok(not has_table_privilege('authenticated', 'private.pings', 'select'),
  'signed-in users cannot read who pinged whom');

set local role service_role;
select is(pg_temp.alice_pings('00000000-0000-0000-0000-00000000000c'), 'not_friends', 'no pings to strangers');
select is(pg_temp.alice_pings('00000000-0000-0000-0000-00000000000a'), 'not_friends', 'no pings to yourself');
select is(pg_temp.alice_pings('00000000-0000-0000-0000-00000000000b'), 'not_here', 'only to friends at uni');

reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
update public.presence set status = 'hidden' where user_id = '00000000-0000-0000-0000-00000000000b';
reset role;
set local role service_role;
select is(pg_temp.alice_pings('00000000-0000-0000-0000-00000000000b'), 'not_here', 'never to someone in ghost mode');

reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
update public.presence set status = 'at_uni' where user_id = '00000000-0000-0000-0000-00000000000b';
reset role;
set local role service_role;
select is((select sender_name from public.claim_ping('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b')),
  'Alice', 'a friend at uni can be pinged, and the message names the sender');
select is(pg_temp.alice_pings('00000000-0000-0000-0000-00000000000b'), 'too_soon', 'one ping per friend every 10 minutes');

-- 11 minutes later it works again.
reset role;
update private.pings set sent_at = now() - interval '11 minutes';
set local role service_role;
select is(pg_temp.alice_pings('00000000-0000-0000-0000-00000000000b'), 'ok', 'after 10 minutes another ping works');

-- At most 10 an hour: alice has 2; eight more (backdated past the 10-minute rule) fill it up.
reset role;
update private.pings set sent_at = now() - interval '11 minutes';
insert into private.pings (sender_id, recipient_id, sent_at)
select '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b', now() - interval '20 minutes'
from generate_series(1, 8);
set local role service_role;
select is(pg_temp.alice_pings('00000000-0000-0000-0000-00000000000b'), 'too_many', 'at most 10 pings an hour');

-- A stale "at uni" (no refresh for 12 hours) counts as not there, like on the radar.
reset role;
update private.pings set sent_at = now() - interval '2 hours';
alter table public.presence disable trigger user;
update public.presence set updated_at = now() - interval '13 hours' where user_id = '00000000-0000-0000-0000-00000000000b';
alter table public.presence enable trigger user;
set local role service_role;
select is(pg_temp.alice_pings('00000000-0000-0000-0000-00000000000b'), 'not_here', 'not to someone whose status is stale');

select * from finish();
rollback;
