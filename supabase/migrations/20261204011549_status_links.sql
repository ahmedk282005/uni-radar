-- Status links: automatic status for iPhones without the app.
--
-- iPhone friends use the web version plus two Apple Shortcuts automations ("when I arrive at
-- TUHH" / "when I leave TUHH"). iOS decides arrive/leave on the phone; the automation only opens
-- a personal link, and the `status-link` Edge Function passes it to set_status_with_token below.
-- No position ever reaches the server, same as with the app.
--
-- The link carries a random token instead of a login, because a shortcut can't sign in.
-- Only a SHA-256 hash of the token is stored: the token itself is shown once, in the web app.
-- Whoever has the link can set that one person's status to "at uni" or "not at uni" (nothing
-- else: no reading, no ghost mode, no other person). Making a new link revokes the old one.


create table private.status_links (
  user_id uuid primary key references auth.users (id) on delete cascade,
  token_hash bytea not null unique,
  created_at timestamptz not null default now()
);

-- Not reachable through the Data API (private schema); RLS without policies as a second lock.
alter table private.status_links enable row level security;
revoke all on table private.status_links from public, anon, authenticated;


-- Makes (or replaces) the caller's link token and returns it. The only time the token exists
-- outside the caller's phone: it isn't stored, so it can't be shown again later.
create function public.create_status_link_token()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  -- 32 random bytes = 256 bits: guessing a link is hopeless, so there is no attempt limit.
  token text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  if caller is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;

  insert into private.status_links (user_id, token_hash)
  values (caller, extensions.digest(token, 'sha256'))
  on conflict (user_id) do update
    set token_hash = excluded.token_hash, created_at = now();

  return token;
end;
$$;

revoke execute on function public.create_status_link_token() from public, anon;
grant execute on function public.create_status_link_token() to authenticated;


-- When the caller's current link was made, or NULL without one (the web app shows which).
create function public.my_status_link_created_at()
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$
  select created_at from private.status_links where user_id = (select auth.uid());
$$;

revoke execute on function public.my_status_link_created_at() from public, anon;
grant execute on function public.my_status_link_created_at() to authenticated;


-- Turns the caller's link off: the automations stop changing anything.
create function public.delete_status_link_token()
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

  delete from private.status_links where user_id = caller;
end;
$$;

revoke execute on function public.delete_status_link_token() from public, anon;
grant execute on function public.delete_status_link_token() to authenticated;


-- Called by the Edge Function only (service_role), never by apps: it acts without a login.
-- Returns what happened, for the shortcut's (rarely seen) result:
--   'saved'       status set (or refreshed: the same status again still stamps updated_at)
--   'ghost_mode'  the person is hidden; ghost mode wins, nothing changed
--   'unknown'     no link with this token (wrong, or replaced by a newer one)
create function public.set_status_with_token(token text, new_status text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner uuid;
begin
  if new_status not in ('at_uni', 'not_at_uni') then
    raise exception 'Status must be at_uni or not_at_uni.' using errcode = '22023';
  end if;

  select user_id into owner
  from private.status_links
  where token_hash = extensions.digest(token, 'sha256');

  if owner is null then
    return 'unknown';
  end if;

  -- A link only says "on campus or not", so any building from the app is cleared.
  update public.presence
  set status = new_status, building = null
  where user_id = owner and status <> 'hidden';

  if not found then
    return 'ghost_mode';
  end if;
  return 'saved';
end;
$$;

revoke execute on function public.set_status_with_token(text, text) from public, anon, authenticated;
grant execute on function public.set_status_with_token(text, text) to service_role;
