-- Terms of use acceptance (#174): accept_terms() records the version for the caller only, never
-- goes backwards, rejects anything that isn't a date, can't be reached by anon, and the record is
-- part of "Download my data" and unreachable directly.
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local', '{"display_name":"A"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local', '{"display_name":"B"}');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

select ok(not has_function_privilege('anon', 'public.accept_terms(text)', 'execute'), 'anon can''t accept');
select ok(has_function_privilege('authenticated', 'public.accept_terms(text)', 'execute'), 'signed-in people can');
select ok(not has_table_privilege('authenticated', 'private.terms_acceptances', 'select'), 'nobody reads the table directly');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.accept_terms('2026-12-14');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select throws_ok($$ select public.accept_terms('yes please') $$, '23514', null, 'only a date counts as a version');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is((select public.export_my_data() #>> '{terms_accepted,version}'), '2026-12-14', 'the export shows the accepted version');

-- A newer version replaces it, an older one doesn't.
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.accept_terms('2027-01-01');
select public.accept_terms('2026-12-14');
reset role;
select is((select version from private.terms_acceptances where user_id = '00000000-0000-0000-0000-00000000000a'),
  '2027-01-01', 'a version never goes backwards');
select ok((select first_accepted_at <= accepted_at from private.terms_acceptances
  where user_id = '00000000-0000-0000-0000-00000000000a'), 'first acceptance time is kept');

-- Only the caller's own row.
select is((select count(*)::integer from private.terms_acceptances), 1, 'b has no row yet');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is((select public.export_my_data() #>> '{terms_accepted,version}'), null, 'b''s export has no terms of a''s');
select public.accept_terms('2026-12-14');
select is((select public.export_my_data() #>> '{terms_accepted,version}'), '2026-12-14', 'and then b''s own');
reset role;
select is((select count(*)::integer from private.terms_acceptances), 2, 'one row each');

select set_config('request.jwt.claims', '', true);
select throws_ok($$ select public.accept_terms('2026-12-14') $$, '42501', null, 'not signed in is refused');

select * from finish();
rollback;
