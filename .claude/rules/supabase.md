---
paths:
  - "supabase/**"
  - "src/features/**/*-api.ts"
  - "src/lib/supabase.ts"
---

# Supabase

- `supabase/migrations/` is the record of what's live. New migration:
  `npx supabase migration new <name>` → test locally (`npm run db:start`, `npm run test:db`,
  `npx supabase db advisors`) → the live push happens only through the release skill, with the
  user's OK.
- Every table: RLS on, policies + explicit grants (nothing for `anon`) in the same migration,
  pgTAP tests impersonating users (`set_config('request.jwt.claims', …)` + `set local role
  authenticated`) including a stranger who must see nothing. Copy the setup of an existing file
  in `supabase/tests/`. `15_schema_guards.test.sql` checks the rules below for every table and
  function at once: when it fails, fix the migration rather than loosening the guard.
- Writes that need checks go through `security definer` functions in `public` with
  `set search_path = ''`, an `auth.uid()` check, `execute` revoked from `public`/`anon`; RLS
  helpers live in schema `private`.
- Realtime: subscribe to UPDATE/INSERT only — Postgres can't apply RLS to DELETE events.
- The Data API turns a NULL function result into an all-null row: return no row instead.
- `supabase db query` runs one statement per call.
- Live database (read-only): `npx supabase db query --remote=<ref> --read-only "<sql>"`
  (ref = subdomain of `EXPO_PUBLIC_SUPABASE_URL`; never write the ref into committed files).
- Edge Functions (Deno) live in `supabase/functions/`, excluded from the app's tsconfig:
  `npx supabase functions deploy <name> --remote=<ref>` (with the user's OK).
