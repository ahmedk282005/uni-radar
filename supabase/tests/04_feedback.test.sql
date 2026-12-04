-- Beta feedback: signed-in users can send it (named or anonymous) through send_feedback();
-- nobody can read it back, and a stranger sees nothing.
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@test.local', '{"display_name":"Alice"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@test.local',   '{"display_name":"Bob"}');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- Who may do what.
select ok(not has_function_privilege('anon', 'public.send_feedback(text, boolean)', 'execute'),
  'anon cannot send feedback');
select ok(has_function_privilege('authenticated', 'public.send_feedback(text, boolean)', 'execute'),
  'signed-in users can send feedback');
select ok(not has_table_privilege('anon', 'public.feedback', 'select'), 'anon cannot read feedback');
select ok(not has_table_privilege('authenticated', 'public.feedback', 'select'),
  'signed-in users cannot read feedback');
select ok(not has_table_privilege('authenticated', 'public.feedback', 'insert'),
  'signed-in users cannot write the table directly');
select ok(not has_table_privilege('authenticated', 'public.feedback', 'delete'),
  'signed-in users cannot delete feedback');

-- alice sends named and anonymous feedback.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select lives_ok($$select public.send_feedback('  Love the radar  ', false)$$,
  'a user can send feedback with their name');
select lives_ok($$select public.send_feedback('Dark mode is too dark', true)$$,
  'a user can send feedback anonymously');
select throws_ok($$select public.send_feedback('   ', false)$$, '23514', null,
  'empty feedback is refused');
select throws_ok($$select public.send_feedback(repeat('x', 2001), false)$$, '23514', null,
  'feedback is at most 2000 characters');

-- bob, a stranger to alice's feedback, sees nothing of it.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select throws_ok($$select count(*) from public.feedback$$, '42501', null,
  'another user cannot read anyone''s feedback');

-- Back to the database owner to check what was stored.
reset role;
select results_eq(
  $$select user_id, message from public.feedback order by id$$,
  $$values ('00000000-0000-0000-0000-00000000000a'::uuid, 'Love the radar'), (null::uuid, 'Dark mode is too dark')$$,
  'named feedback carries the sender, anonymous none; spaces are trimmed');

-- Named feedback goes with the account; anonymous feedback stays.
delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
select is((select count(*)::int from public.feedback), 1,
  'deleting the account deletes its named feedback, not the anonymous one');
select is((select user_id from public.feedback), null, 'the anonymous message is what stays');

select * from finish();
rollback;
