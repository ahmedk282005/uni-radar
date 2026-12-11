-- Guards over the whole schema (#165), so that a future migration can't quietly break the rules in
-- CLAUDE.md ("Privacy rules" and "Security rules"). The other test files check what each feature
-- does; this one checks every table and function at once, including ones that don't exist yet.
-- When one of these fails, the message names the table or function that broke the rule.
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

-- Our schemas. Objects that belong to an extension (pgTAP, pg_cron, …) are left out: they are
-- Supabase's, not ours.
create function pg_temp.our_functions() returns setof regprocedure language sql as $$
  select p.oid::regprocedure from pg_proc p
  where p.pronamespace in ('public'::regnamespace, 'private'::regnamespace)
    and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e');
$$;

-- Security rule: every table has row-level security, so a forgotten policy means "nobody sees
-- anything", never "everybody sees everything".
select is_empty($$
  select n.nspname || '.' || c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname in ('public', 'private') and c.relkind in ('r', 'p') and not c.relrowsecurity
$$, 'every table in public and private has row-level security on');

-- Security rule: nothing for anon. Signed-out visitors (anyone with the app's public key) get no
-- table, view or function at all.
select is_empty($$
  select table_schema || '.' || table_name || ': ' || privilege_type
  from information_schema.role_table_grants
  where grantee = 'anon' and table_schema in ('public', 'private')
  union all
  select table_schema || '.' || table_name || '.' || column_name || ': ' || privilege_type
  from information_schema.column_privileges
  where grantee = 'anon' and table_schema in ('public', 'private')
$$, 'anon has no privileges on any table, view or column');

select is_empty($$
  select f::text from pg_temp.our_functions() f where has_function_privilege('anon', f, 'execute')
$$, 'anon cannot call any of our functions');

-- Sequences (the counters behind id columns) too: rows are only created by functions running as
-- the owner, so neither signed-out nor signed-in callers need them (#185).
select is_empty($$
  select c.oid::regclass::text || ' (' || r || ')' from pg_class c, unnest(array['anon', 'authenticated']) r
  where c.relkind = 'S' and c.relnamespace in ('public'::regnamespace, 'private'::regnamespace)
    and (has_sequence_privilege(r, c.oid, 'usage') or has_sequence_privilege(r, c.oid, 'select')
      or has_sequence_privilege(r, c.oid, 'update'))
$$, 'nobody but the owner can use our sequences');

-- Signed-in people have no table-wide INSERT/UPDATE/DELETE: writes go through functions that check
-- who is asking (see .claude/rules/supabase.md), except a few columns of their own row (RLS
-- limits the row). A table-wide grant would let the app's public API skip those checks.
select is_empty($$
  select table_schema || '.' || table_name || ': ' || privilege_type
  from information_schema.role_table_grants
  where grantee = 'authenticated' and table_schema in ('public', 'private')
    and privilege_type <> 'SELECT'
$$, 'signed-in people have no table-wide write grants');

-- The only columns the app may write directly. Adding one is a deliberate decision: add it here,
-- in the same PR as its grant, and say why in the migration.
select set_eq($$
  select table_name || '.' || column_name || ': ' || privilege_type
  from information_schema.column_privileges
  where grantee = 'authenticated' and table_schema in ('public', 'private')
    and privilege_type <> 'SELECT'
$$, array[
  'presence.status: UPDATE', 'presence.building: UPDATE', 'presence.note: UPDATE',
  'profiles.display_name: UPDATE',
  'profiles.arrival_alerts_allowed: UPDATE', 'profiles.counted_on_campus: UPDATE'
], 'signed-in people write directly only to the allowed columns of their own row');

-- A text column the app may write directly needs a CHECK constraint that bounds it (a length or
-- a list of values), or one account could store megabytes in it that every friend's phone then
-- downloads (#296: profiles.avatar_url accepted 1 MB). Booleans and other fixed-size types are fine.
select is_empty($$
  select cp.table_name || '.' || cp.column_name
  from information_schema.column_privileges cp
  join pg_attribute a
    on a.attrelid = (quote_ident(cp.table_schema) || '.' || quote_ident(cp.table_name))::regclass
   and a.attname = cp.column_name
  where cp.grantee = 'authenticated' and cp.table_schema in ('public', 'private')
    and cp.privilege_type in ('INSERT', 'UPDATE')
    and a.atttypid in ('text'::regtype, 'varchar'::regtype, 'jsonb'::regtype, 'json'::regtype, 'bytea'::regtype)
    and not exists (
      select 1 from pg_constraint c
      where c.conrelid = a.attrelid and c.contype = 'c' and a.attnum = any (c.conkey)
    )
$$, 'every text column the app may write directly has a CHECK constraint');

-- Tables in `private` are only reached through functions: no direct access at all.
select is_empty($$
  select table_name || ': ' || privilege_type from information_schema.role_table_grants
  where grantee in ('anon', 'authenticated') and table_schema = 'private'
$$, 'nobody reads private tables directly');

-- A security definer function runs with the owner's rights. Without a fixed, empty search_path
-- a caller could put their own table or function in its way (a classic Postgres attack). Ours use
-- an empty path; `pg_catalog` (Supabase's own rls_auto_enable() on the live project) is safe too.
select is_empty($$
  select p.oid::regprocedure::text from pg_proc p
  where p.oid in (select pg_temp.our_functions()) and p.prosecdef
    and not (coalesce(p.proconfig, '{}') && array['search_path=""', 'search_path=pg_catalog'])
$$, 'every security definer function fixes its search_path');

-- Every security definer function the app may call has to know who is calling, or it would act
-- for anybody. A function that truly needs no caller would be a new kind: add it to the list
-- below with a comment saying why.
select is_empty($$
  select p.oid::regprocedure::text from pg_proc p
  where p.pronamespace = 'public'::regnamespace and p.prosecdef
    and p.oid in (select pg_temp.our_functions())
    and has_function_privilege('authenticated', p.oid, 'execute')
    and p.prosrc not ilike '%auth.uid()%'
$$, 'every security definer function the app can call checks auth.uid()');

-- Views skip row-level security unless they run with the caller's rights.
select is_empty($$
  select n.nspname || '.' || c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname in ('public', 'private') and c.relkind in ('v', 'm')
    and not ('security_invoker=true' = any(coalesce(c.reloptions, '{}')))
$$, 'no view bypasses row-level security');

-- Privacy rule 1: the server never stores coordinates. Catches the obvious ways a migration could
-- start doing it (a column called latitude, lng, coords, position, accuracy, … or a PostGIS type).
select is_empty($$
  select table_schema || '.' || table_name || '.' || column_name from information_schema.columns
  where table_schema in ('public', 'private')
    and (column_name ~* '(^|_)(lat|lon|lng|latitude|longitude|coords?|coordinates?|geo|geom|geometry|geography|position|accuracy|altitude|heading|speed)(_|$)'
      or udt_name in ('point', 'geometry', 'geography', 'box', 'circle', 'path', 'polygon'))
$$, 'no table has a column that could hold a position');

-- Privacy rule 2: no location history. Presence is one row per person, overwritten.
select col_is_pk('public', 'presence', 'user_id', 'presence has one row per person (no history)');

-- Realtime sends changes to subscribed phones. Only these three tables are meant to (with RLS
-- deciding who gets which row); private tables must never be broadcast.
select set_eq($$
  select schemaname || '.' || tablename from pg_publication_tables where pubname = 'supabase_realtime'
$$, array['public.presence', 'public.plans', 'public.plan_answers'],
  'realtime broadcasts only presence, plans and plan answers');

select * from finish();
rollback;
