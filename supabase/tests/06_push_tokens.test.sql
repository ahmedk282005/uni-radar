-- Push tokens (#23): who may add, remove and read them.
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@test.local', '{"display_name":"Alice"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@test.local',   '{"display_name":"Bob"}');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- Who may call what.
select ok(not has_function_privilege('anon', 'public.register_push_token(text, text, text)', 'execute'),
  'anon cannot register a token');
select ok(not has_function_privilege('authenticated', 'public.push_tokens_for(uuid[])', 'execute'),
  'signed-in users cannot look up tokens (only Edge Functions can)');
select ok(not has_function_privilege('authenticated', 'public.forget_push_tokens(text[])', 'execute'),
  'signed-in users cannot delete tokens in bulk');
select ok(has_function_privilege('service_role', 'public.push_tokens_for(uuid[])', 'execute'),
  'Edge Functions (service_role) can look up tokens');
select ok(not has_table_privilege('authenticated', 'private.push_tokens', 'select'),
  'signed-in users cannot read the table');

-- alice turns notifications on.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select lives_ok($$ select public.register_push_token('ExponentPushToken[alice-phone]', 'android') $$,
  'alice registers her phone');
select lives_ok($$ select public.register_push_token('ExponentPushToken[alice-phone]', 'android') $$,
  'registering again (every app start) is fine');
select throws_ok($$ select public.register_push_token('not a token', 'android') $$,
  '23514', null, 'something that is not an Expo token is refused');
select throws_ok($$ select public.register_push_token('ExponentPushToken[x]', 'web') $$,
  '22023', null, 'only android and ios');

-- bob can't remove alice's token.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.unregister_push_token('ExponentPushToken[alice-phone]');
reset role;
set local role service_role;
select is((select count(*)::int from public.push_tokens_for(array['00000000-0000-0000-0000-00000000000a']::uuid[])),
  1, 'bob cannot remove alice''s token');
select is((select count(*)::int from public.push_tokens_for(array['00000000-0000-0000-0000-00000000000b']::uuid[])),
  0, 'bob has no tokens');

-- bob signs in on alice's phone: the phone now belongs to bob.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.register_push_token('ExponentPushToken[alice-phone]', 'android');
reset role;
set local role service_role;
select is((select count(*)::int from public.push_tokens_for(array['00000000-0000-0000-0000-00000000000a']::uuid[])),
  0, 'alice no longer gets notifications on a phone bob signed into');
select is((select user_id from public.push_tokens_for(array['00000000-0000-0000-0000-00000000000b']::uuid[])),
  '00000000-0000-0000-0000-00000000000b'::uuid, 'bob does');

-- Language of notifications (#155): stored per phone, German or English.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.register_push_token('ExponentPushToken[bob-phone]', 'ios', 'de');
reset role;
set local role service_role;
select is((select language from public.push_tokens_for(array['00000000-0000-0000-0000-00000000000b']::uuid[]) where token = 'ExponentPushToken[bob-phone]'),
  'de', 'the phone''s language is stored');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.register_push_token('ExponentPushToken[bob-phone]', 'ios');
reset role;
set local role service_role;
select is((select language from public.push_tokens_for(array['00000000-0000-0000-0000-00000000000b']::uuid[]) where token = 'ExponentPushToken[bob-phone]'),
  'de', 'an older app that sends no language leaves it as it was');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.register_push_token('ExponentPushToken[bob-phone]', 'ios', 'en');
reset role;
set local role service_role;
select is((select language from public.push_tokens_for(array['00000000-0000-0000-0000-00000000000b']::uuid[]) where token = 'ExponentPushToken[bob-phone]'),
  'en', 'changing the app language updates it');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.register_push_token('ExponentPushToken[bob-phone]', 'ios', 'fr');
reset role;
set local role service_role;
select is((select language from public.push_tokens_for(array['00000000-0000-0000-0000-00000000000b']::uuid[]) where token = 'ExponentPushToken[bob-phone]'),
  'en', 'any language but German counts as English');

-- A phone that moves to someone else starts from English, not the previous owner's language.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.register_push_token('ExponentPushToken[shared-phone]', 'ios', 'de');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.register_push_token('ExponentPushToken[shared-phone]', 'ios');
reset role;
set local role service_role;
select is((select language from public.push_tokens_for(array['00000000-0000-0000-0000-00000000000a']::uuid[]) where token = 'ExponentPushToken[shared-phone]'),
  'en', 'a phone passed to someone else does not keep the previous language');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.unregister_push_token('ExponentPushToken[bob-phone]');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.unregister_push_token('ExponentPushToken[shared-phone]');
reset role;
set local role service_role;
select is((select count(*)::int from public.push_tokens_for(array['00000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-00000000000b']::uuid[])
    where token in ('ExponentPushToken[bob-phone]', 'ExponentPushToken[shared-phone]')),
  0, 'language test phones removed again');
select ok(has_function_privilege('authenticated', 'public.register_push_token(text, text, text)', 'execute'),
  'signed-in users can register with a language');

-- Turning off removes it.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.unregister_push_token('ExponentPushToken[alice-phone]');
reset role;
set local role service_role;
select is((select count(*)::int from public.push_tokens_for(array['00000000-0000-0000-0000-00000000000b']::uuid[])),
  0, 'turning notifications off removes the token');

-- At most ten phones per person.
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.register_push_token(format('ExponentPushToken[p%s]', n), 'ios') from generate_series(1, 12) n;
reset role;
set local role service_role;
select is((select count(*)::int from public.push_tokens_for(array['00000000-0000-0000-0000-00000000000a']::uuid[])),
  10, 'only ten tokens are kept per person');

-- Expo says a token is dead: it's forgotten.
select public.forget_push_tokens(array[(select token from public.push_tokens_for(array['00000000-0000-0000-0000-00000000000a']::uuid[]) limit 1)]);
select is((select count(*)::int from public.push_tokens_for(array['00000000-0000-0000-0000-00000000000a']::uuid[])),
  9, 'dead tokens are forgotten');

-- Deleting the account removes its tokens.
reset role;
delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
select is((select count(*)::int from private.push_tokens), 0, 'deleting the account removes its tokens');

select * from finish();
rollback;
