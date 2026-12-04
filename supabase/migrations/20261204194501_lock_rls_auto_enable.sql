-- rls_auto_enable() is not ours: Supabase installs it on hosted projects with the event trigger
-- `ensure_rls`, which turns on RLS for every new table in `public`. That safety net stays.
-- It is SECURITY DEFINER and in the API schema, so by default anyone could call it through
-- /rest/v1/rpc. Event triggers don't check EXECUTE when they fire, so revoking it keeps the
-- trigger working and only stops app users from calling it.
-- The local database doesn't have the function, hence the existence check.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end
$$;
