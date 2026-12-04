-- Push notifications (#23): where to send them.
--
-- Each phone that turned notifications on in Settings registers its Expo push token here.
-- Expo's push service turns the token into an Android (FCM) or iPhone (APNs) delivery, so the
-- server never needs Firebase or Apple keys. A token is not a password, but whoever has it
-- can send that phone notifications through our Expo project, so nobody can read the table:
-- apps only add and remove their own token through the functions below, and only Edge
-- Functions (service_role) look tokens up to send.
--
-- No location here: notifications are about statuses, plans and pings the server already has.


create table private.push_tokens (
  -- One row per phone. The token stays the same for an app install, so it is the key: if
  -- someone else signs in on the same phone, the row moves to them (see register_push_token).
  token text primary key
    check (length(token) <= 200 and token ~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]+\]$'),
  user_id uuid not null references auth.users (id) on delete cascade,
  platform text not null check (platform in ('android', 'ios')),
  -- Refreshed on every app start, so tokens of phones that stopped using the app can be
  -- cleaned up later if needed (Expo also tells us when a token no longer works).
  updated_at timestamptz not null default now()
);

create index push_tokens_user_id_idx on private.push_tokens (user_id);

-- Not reachable through the Data API (private schema); RLS without policies as a second lock.
alter table private.push_tokens enable row level security;
revoke all on table private.push_tokens from public, anon, authenticated;


-- Called by the app when notifications are turned on and on every start while they're on.
create function public.register_push_token(token text, platform text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
begin
  if caller is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;
  if platform not in ('android', 'ios') then
    raise exception 'Platform must be android or ios.' using errcode = '22023';
  end if;

  insert into private.push_tokens (token, user_id, platform)
  values (token, caller, platform)
  on conflict on constraint push_tokens_pkey do update
    set user_id = excluded.user_id, platform = excluded.platform, updated_at = now();

  -- Nobody has ten phones: keep the ten most recently used, so a buggy or hostile app can't
  -- fill the table.
  delete from private.push_tokens t
  where t.user_id = caller
    and t.token not in (
      select k.token from private.push_tokens k
      where k.user_id = caller
      order by k.updated_at desc
      limit 10
    );
end;
$$;

revoke execute on function public.register_push_token(text, text) from public, anon;
grant execute on function public.register_push_token(text, text) to authenticated;


-- Called when notifications are turned off and on sign-out: this phone gets nothing more.
-- Only removes the caller's own token.
create function public.unregister_push_token(token text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
begin
  if caller is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;

  delete from private.push_tokens t where t.token = unregister_push_token.token and t.user_id = caller;
end;
$$;

revoke execute on function public.unregister_push_token(text) from public, anon;
grant execute on function public.unregister_push_token(text) to authenticated;


-- Edge Functions only: the tokens of these people's phones, to send to.
create function public.push_tokens_for(user_ids uuid[])
returns table (user_id uuid, token text)
language sql
stable
security definer
set search_path = ''
as $$
  select t.user_id, t.token from private.push_tokens t where t.user_id = any (user_ids);
$$;

revoke execute on function public.push_tokens_for(uuid[]) from public, anon, authenticated;
grant execute on function public.push_tokens_for(uuid[]) to service_role;


-- Edge Functions only: Expo said these tokens no longer work (app uninstalled, notifications
-- blocked), so stop sending to them.
create function public.forget_push_tokens(tokens text[])
returns void
language sql
security definer
set search_path = ''
as $$
  delete from private.push_tokens t where t.token = any (tokens);
$$;

revoke execute on function public.forget_push_tokens(text[]) from public, anon, authenticated;
grant execute on function public.forget_push_tokens(text[]) to service_role;
