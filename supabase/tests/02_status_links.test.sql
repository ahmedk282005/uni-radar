-- Status links (iPhone Shortcuts): who may make, read and use them, and that ghost mode wins.
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@test.local', '{"display_name":"Alice"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@test.local',   '{"display_name":"Bob"}');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- Who may call what.
select ok(not has_function_privilege('anon', 'public.create_status_link_token()', 'execute'),
  'anon cannot make a link');
select ok(not has_function_privilege('anon', 'public.set_status_with_token(text, text)', 'execute'),
  'anon cannot use a link directly');
select ok(not has_function_privilege('authenticated', 'public.set_status_with_token(text, text)', 'execute'),
  'signed-in users cannot use a link directly (only the Edge Function can)');
select ok(has_function_privilege('service_role', 'public.set_status_with_token(text, text)', 'execute'),
  'the Edge Function (service_role) can use a link');
select ok(not has_table_privilege('authenticated', 'private.status_links', 'select'),
  'signed-in users cannot read the stored hashes');

-- alice makes a link.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is((select public.my_status_link_created_at()), null, 'no link at first');
create temp table t_token on commit drop as select public.create_status_link_token() as token;
grant select on t_token to authenticated, service_role;
select matches((select token from t_token), '^[0-9a-f]{64}$', 'the token is 64 hex characters');
select isnt((select public.my_status_link_created_at()), null, 'the link now exists');

-- bob can't see whether alice has one.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is((select public.my_status_link_created_at()), null, 'bob only sees his own link (none)');

-- Using it (as the Edge Function).
reset role;
set local role service_role;
select is((select public.set_status_with_token((select token from t_token), 'at_uni')), 'saved',
  'the link sets the status');
reset role;
select is((select status from public.presence where user_id = '00000000-0000-0000-0000-00000000000a'),
  'at_uni', 'alice is at uni');
select is((select status from public.presence where user_id = '00000000-0000-0000-0000-00000000000b'),
  'not_at_uni', 'bob is untouched');

set local role service_role;
select is((select public.set_status_with_token(repeat('0', 64), 'at_uni')), 'unknown',
  'a wrong token changes nothing');
select throws_ok(format('select public.set_status_with_token(%L, ''hidden'')', (select token from t_token)),
  '22023', null, 'a link cannot turn on ghost mode (or set anything else)');

-- Ghost mode wins.
reset role;
update public.presence set status = 'hidden', building = null
where user_id = '00000000-0000-0000-0000-00000000000a';
set local role service_role;
select is((select public.set_status_with_token((select token from t_token), 'at_uni')), 'ghost_mode',
  'while hidden the link reports ghost mode');
reset role;
select is((select status from public.presence where user_id = '00000000-0000-0000-0000-00000000000a'),
  'hidden', 'and alice stays hidden');

-- A new link replaces the old one; deleting turns it off.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
create temp table t_token2 on commit drop as select public.create_status_link_token() as token;
grant select on t_token2 to authenticated, service_role;
reset role;
update public.presence set status = 'not_at_uni' where user_id = '00000000-0000-0000-0000-00000000000a';
set local role service_role;
select is((select public.set_status_with_token((select token from t_token), 'at_uni')), 'unknown',
  'the old link stops working once a new one is made');
select is((select public.set_status_with_token((select token2.token from t_token2 token2), 'at_uni')), 'saved',
  'the new link works');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.delete_status_link_token();
reset role;
set local role service_role;
select is((select public.set_status_with_token((select token from t_token2), 'not_at_uni')), 'unknown',
  'a deleted link stops working');

select * from finish();
rollback;
