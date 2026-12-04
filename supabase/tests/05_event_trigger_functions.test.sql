-- Event-trigger functions in `public` (such as Supabase's rls_auto_enable(), which turns on RLS
-- for new tables) must not be callable by app users through /rest/v1/rpc.
begin;
create extension if not exists pgtap with schema extensions;
select plan(2);

select is_empty($$
  select p.oid::regprocedure::text from pg_proc p
  where p.pronamespace = 'public'::regnamespace
    and p.prorettype = 'event_trigger'::regtype
    and has_function_privilege('anon', p.oid, 'execute')
$$, 'anon cannot call event-trigger functions');

select is_empty($$
  select p.oid::regprocedure::text from pg_proc p
  where p.pronamespace = 'public'::regnamespace
    and p.prorettype = 'event_trigger'::regtype
    and has_function_privilege('authenticated', p.oid, 'execute')
$$, 'signed-in users cannot call event-trigger functions');

select * from finish();
rollback;
