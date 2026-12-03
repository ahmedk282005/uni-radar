-- Milestone 6: several groups per person, managing them, a limit on guessing invite codes,
-- and deleting one's account.
--
-- Same rules as the groups migration: every function that writes is SECURITY DEFINER,
-- checks that the caller is signed in, does one job, and only ever acts for auth.uid().
-- Ghost mode needs no change here: the app can already set its own row to 'hidden', and
-- the check constraint keeps a hidden row from carrying a building.


-- ===========================================================================
-- Limit on wrong invite codes
--
-- With ~887 million codes guessing is already hopeless, but nothing stopped a script from
-- trying anyway. After 10 wrong codes in an hour, join_group refuses for the rest of the hour.
-- Only the user id and the time are kept, and only for a day; never the code that was tried.
-- ===========================================================================

create table private.invite_code_failures (
  user_id uuid not null references auth.users (id) on delete cascade,
  failed_at timestamptz not null default now()
);

create index invite_code_failures_user_time_idx
  on private.invite_code_failures (user_id, failed_at);

-- Not reachable through the Data API (private schema); RLS without policies as a second lock.
alter table private.invite_code_failures enable row level security;
revoke all on table private.invite_code_failures from public, anon, authenticated;

-- Replaces join_group from the groups migration. Differences:
--   - a wrong code returns no row instead of raising an error. A raised error would roll back
--     the recorded failure, and the limit would never count anything. No row rather than NULL:
--     through the Data API a NULL group arrives as a group with every field null, which older
--     app versions would take for a joined group; no row makes their .single() fail instead.
--   - refuses with UR429 after too many wrong codes.
drop function public.join_group(text);

create function public.join_group(code text)
returns setof public.groups
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  found_group public.groups;
begin
  if caller is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;

  delete from private.invite_code_failures
  where user_id = caller and failed_at < now() - interval '1 day';

  if (
    select count(*) from private.invite_code_failures
    where user_id = caller and failed_at > now() - interval '1 hour'
  ) >= 10 then
    raise exception 'Too many wrong invite codes. Please try again in an hour.' using errcode = 'UR429';
  end if;

  select * into found_group
  from public.groups
  where invite_code = upper(trim(code));

  if not found then
    insert into private.invite_code_failures (user_id) values (caller);
    return;
  end if;

  -- Joining a group you're already in is harmless.
  insert into public.group_members (group_id, user_id)
  values (found_group.id, caller)
  on conflict do nothing;

  return next found_group;
end;
$$;

revoke execute on function public.join_group(text) from public, anon;
grant execute on function public.join_group(text) to authenticated;


-- ===========================================================================
-- Managing a group (any member may: these are small groups of friends)
-- ===========================================================================

-- Leaves a group. The last person to leave takes the group with them, so no unused invite
-- code stays valid.
create function public.leave_group(target_group_id bigint)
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

  delete from public.group_members
  where group_id = target_group_id and user_id = caller;

  if not found then
    raise exception 'You are not in this group.' using errcode = 'P0002';
  end if;

  delete from public.groups g
  where g.id = target_group_id
    and not exists (select 1 from public.group_members m where m.group_id = g.id);
end;
$$;

create function public.rename_group(target_group_id bigint, new_name text)
returns public.groups
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  changed public.groups;
begin
  if caller is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;

  update public.groups g
  set name = trim(new_name)
  where g.id = target_group_id
    and exists (
      select 1 from public.group_members m where m.group_id = g.id and m.user_id = caller
    )
  returning * into changed;

  if not found then
    raise exception 'You are not in this group.' using errcode = 'P0002';
  end if;

  return changed;
end;
$$;

-- A fresh invite code, e.g. after the old one was shared too widely. The old one stops working.
create function public.new_invite_code(target_group_id bigint)
returns public.groups
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  changed public.groups;
begin
  if caller is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.group_members m where m.group_id = target_group_id and m.user_id = caller
  ) then
    raise exception 'You are not in this group.' using errcode = 'P0002';
  end if;

  -- A clash with an existing code is very unlikely, but possible: just try a new one.
  loop
    begin
      update public.groups
      set invite_code = private.generate_invite_code()
      where id = target_group_id
      returning * into changed;
      exit;
    exception when unique_violation then
      -- loop again with a fresh code
    end;
  end loop;

  return changed;
end;
$$;

revoke execute on function public.leave_group(bigint) from public, anon;
revoke execute on function public.rename_group(bigint, text) from public, anon;
revoke execute on function public.new_invite_code(bigint) from public, anon;
grant execute on function public.leave_group(bigint) to authenticated;
grant execute on function public.rename_group(bigint, text) to authenticated;
grant execute on function public.new_invite_code(bigint) to authenticated;


-- ===========================================================================
-- Deleting one's account (docs/SPEC.md F5)
-- ===========================================================================

-- Deletes the login; the foreign keys take the profile, presence row and memberships with it.
-- Groups in which the caller was the only member are deleted too (see leave_group).
-- The app signs out locally right after; the old access token can't read anything any more,
-- since every policy needs a membership or the caller's own (now deleted) rows.
create function public.delete_my_account()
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

  delete from public.groups g
  where g.id in (select m.group_id from public.group_members m where m.user_id = caller)
    and not exists (
      select 1 from public.group_members m where m.group_id = g.id and m.user_id <> caller
    );

  delete from auth.users where id = caller;
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
