-- One-to-one friends (#96): two people can see each other without sharing a group. One sends a
-- request, the other accepts, and from then on they see each other exactly like people who share
-- a group (name, status, note, building if shared), until either of them removes the other.
-- For a friend from outside your groups, and for couples who shouldn't need a "group of two".
--
-- Rules (decided Dec 7, docs/DECISIONS.md):
--   - No search by name. A request needs the other person's friend code (6 characters, same
--     alphabet as group invite codes), which they share as a link or QR. Codes can't be read or
--     listed; a new code makes the old one stop working.
--   - A request shares nothing but names until it's accepted: whoever gets it sees who sent it,
--     the sender sees the name behind the code they typed. No status, note or building.
--   - "Not now" is silent: the sender keeps seeing "Request sent" until the request expires,
--     14 days after it was sent, exactly like one nobody answered, and can't send the same
--     person another one meanwhile. Nobody learns they were turned down.
--   - Removing a friend (either side) ends seeing each other at once, and any arrival bell
--     between the two unless they still share a group.
--   - Limits: 10 wrong codes per hour (counted together with wrong group invite codes), at most
--     20 requests waiting for an answer, no friending yourself.
--   - Ghost mode wins as always: it's a status, so friends see "hidden" just like a group does.
--
-- Both tables live in `private`, which the Data API doesn't expose: the app reads and writes them
-- only through the functions below. A read policy wouldn't do, because the sender of a declined
-- request must see it as still waiting.
--
-- Everything else follows one new helper, private.my_people_ids() = everyone who shares a group
-- with you + your accepted friends. It replaces my_group_member_ids() in the profiles and presence
-- read policies and in the arrival-bell functions. The two functions only Edge Functions call
-- (pings, arrivals) compare two given people with private.can_see_each_other().
-- Realtime needs nothing new: presence UPDATE events already follow the read policy.
--
-- Error codes the app can turn into its own words:
--   42501  not signed in
--   UR429  too many wrong codes this hour (the same as join_group)
--   UR420  20 requests are already waiting for an answer
--   UR422  that's your own friend code


-- ===========================================================================
-- Tables
-- ===========================================================================

create table private.friendships (
  -- One row per pair, the smaller id first, so the same two people can't have two rows.
  user_a uuid not null references public.profiles (id) on delete cascade,
  user_b uuid not null references public.profiles (id) on delete cascade,
  -- Who sent the request: one of the two.
  requested_by uuid not null,
  -- 'declined' = "Not now". Only the person who said it can tell it apart from 'pending'.
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  -- When it was accepted or declined ("friends since" once accepted).
  answered_at timestamptz,
  primary key (user_a, user_b),
  check (user_a < user_b),
  check (requested_by in (user_a, user_b))
);

-- The primary key covers lookups by user_a; "my friendships" also needs user_b.
create index friendships_user_b_idx on private.friendships (user_b);

-- Not reachable through the Data API (private schema); RLS without policies as a second lock.
alter table private.friendships enable row level security;
revoke all on table private.friendships from public, anon, authenticated;

-- One personal code per person, made the first time they open "Add a friend".
create table private.friend_codes (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  code text not null unique,
  created_at timestamptz not null default now()
);

alter table private.friend_codes enable row level security;
revoke all on table private.friend_codes from public, anon, authenticated;


-- ===========================================================================
-- Who can see whom
--
-- SECURITY DEFINER so the policies can read private.friendships, which signed-in users can't.
-- They only ever return data about the calling user (or, for can_see_each_other, are only
-- callable by other database functions).
-- ===========================================================================

-- Ids of the calling user's accepted friends.
create function private.my_friend_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select case when f.user_a = (select auth.uid()) then f.user_b else f.user_a end
  from private.friendships f
  where f.status = 'accepted'
    and (f.user_a = (select auth.uid()) or f.user_b = (select auth.uid()));
$$;

-- Everyone the calling user may see: people who share a group with them (themselves included,
-- once they're in a group) and their accepted friends.
create function private.my_people_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select g.id from private.my_group_member_ids() as g (id)
  union
  select f.id from private.my_friend_ids() as f (id);
$$;

-- Whether two different people see each other: a shared group or an accepted friendship.
-- For the functions that act on two given people (pings, arrivals, removing a friend).
create function private.can_see_each_other(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select a <> b and (
    exists (
      select 1
      from public.group_members mine
      join public.group_members theirs on theirs.group_id = mine.group_id
      where mine.user_id = a and theirs.user_id = b
    )
    or exists (
      select 1 from private.friendships f
      where f.user_a = least(a, b) and f.user_b = greatest(a, b) and f.status = 'accepted'
    )
  );
$$;

-- Policies run as the signed-in user, who therefore needs to reach the first two.
revoke execute on function private.my_friend_ids() from public, anon;
revoke execute on function private.my_people_ids() from public, anon;
grant execute on function private.my_friend_ids() to authenticated;
grant execute on function private.my_people_ids() to authenticated;
-- Only for other database functions: nobody should be able to ask about two other people.
revoke execute on function private.can_see_each_other(uuid, uuid) from public, anon, authenticated;

-- Widen reading of profiles/presence from "my groups" to "my groups and my friends".
drop policy "Users can read profiles of people in their groups" on public.profiles;
create policy "Users can read profiles of their groups and friends"
  on public.profiles for select
  to authenticated
  using (
    (select auth.uid()) = id
    or id in (select private.my_people_ids())
  );

drop policy "Users can read presence of people in their groups" on public.presence;
create policy "Users can read presence of their groups and friends"
  on public.presence for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or user_id in (select private.my_people_ids())
  );


-- ===========================================================================
-- Friend codes (the app calls these)
--
-- SECURITY DEFINER so they can write the tables the app can't. That's why each one checks that
-- the caller is signed in, does one job, and only ever acts for auth.uid().
-- ===========================================================================

-- Your own code, made on first use. Never anyone else's.
create function public.my_friend_code()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  found_code text;
begin
  if caller is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;

  loop
    select c.code into found_code from private.friend_codes c where c.user_id = caller;
    if found then
      return found_code;
    end if;

    begin
      insert into private.friend_codes (user_id, code)
      values (caller, private.generate_invite_code())
      on conflict (user_id) do nothing;
    exception when unique_violation then
      -- Someone else already has this code (very unlikely): loop and try a fresh one.
    end;
  end loop;
end;
$$;

-- A new code, e.g. after the old one was shared too widely. The old one stops working at once;
-- requests already sent with it stay.
create function public.renew_friend_code()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  new_code text;
begin
  if caller is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;

  loop
    begin
      insert into private.friend_codes (user_id, code)
      values (caller, private.generate_invite_code())
      on conflict (user_id) do update set code = excluded.code, created_at = now()
      returning code into new_code;
      return new_code;
    exception when unique_violation then
      -- Someone else already has this code (very unlikely): try a fresh one.
    end;
  end loop;
end;
$$;


-- ===========================================================================
-- Requests (the app calls these)
-- ===========================================================================

-- "Add a friend": sends a request to whoever owns `code`. Returns one row with their id, their
-- name (all the sender learns) and the result: 'pending' (request sent, or already sent) or
-- 'accepted' (you were already friends, or they had asked you too, so now you are).
-- A wrong code returns no row (like join_group: a raised error would undo the counted failure).
create function public.send_friend_request(code text)
returns table (person_id uuid, display_name text, status text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  other uuid;
  pair_a uuid;
  pair_b uuid;
  existing private.friendships;
  result text;
begin
  if caller is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;

  -- Wrong codes share join_group's list and limit: 10 per hour, of either kind.
  delete from private.invite_code_failures w
  where w.user_id = caller and w.failed_at < now() - interval '1 day';

  if (
    select count(*) from private.invite_code_failures w
    where w.user_id = caller and w.failed_at > now() - interval '1 hour'
  ) >= 10 then
    raise exception 'Too many wrong codes. Please try again in an hour.' using errcode = 'UR429';
  end if;

  select c.user_id into other
  from private.friend_codes c
  where c.code = upper(trim(send_friend_request.code));

  if not found then
    insert into private.invite_code_failures (user_id) values (caller);
    return;
  end if;

  if other = caller then
    raise exception 'This is your own friend code.' using errcode = 'UR422';
  end if;

  pair_a := least(caller, other);
  pair_b := greatest(caller, other);

  -- A request nobody accepted within 14 days is over, even before the nightly clean-up.
  delete from private.friendships f
  where f.user_a = pair_a and f.user_b = pair_b
    and f.status <> 'accepted' and f.created_at <= now() - interval '14 days';

  select * into existing
  from private.friendships f
  where f.user_a = pair_a and f.user_b = pair_b
  for update;

  if not found then
    -- Declined requests count too: the sender can't tell them from waiting ones, and if they
    -- didn't count, the limit would give a "Not now" away.
    if (
      select count(*) from private.friendships f
      where f.requested_by = caller and f.status <> 'accepted'
        and f.created_at > now() - interval '14 days'
    ) >= 20 then
      raise exception 'You have 20 friend requests waiting for an answer.' using errcode = 'UR420';
    end if;

    insert into private.friendships (user_a, user_b, requested_by)
    values (pair_a, pair_b, caller)
    on conflict do nothing;
    result := 'pending';
  elsif existing.status = 'accepted' then
    result := 'accepted';
  elsif existing.requested_by = caller then
    -- Asked before: nothing changes. A "Not now" stays hidden and its 14 days keep running.
    result := 'pending';
  else
    -- They had already asked you (even if you said "Not now" back then): you both want it now.
    update private.friendships f
    set status = 'accepted', answered_at = now()
    where f.user_a = pair_a and f.user_b = pair_b;
    result := 'accepted';
  end if;

  return query
    select other, pr.display_name, result
    from public.profiles pr
    where pr.id = other;
end;
$$;

-- Accept or "Not now" for a request someone sent you. Also works on a request you said "Not now"
-- to, as long as it hasn't expired: changing your mind is fine, and the sender never saw the
-- difference.
create function public.answer_friend_request(person uuid, accept boolean)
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

  update private.friendships f
  set status = case when accept then 'accepted' else 'declined' end,
      answered_at = now()
  where f.user_a = least(caller, person) and f.user_b = greatest(caller, person)
    -- Only the person who got the request can answer it.
    and f.requested_by = person
    and f.status in ('pending', 'declined')
    and f.created_at > now() - interval '14 days';

  if not found then
    raise exception 'No friend request from this person.' using errcode = 'P0002';
  end if;
end;
$$;

-- Ends a friendship (either side), or takes back a request you sent. Doing it twice is harmless.
create function public.remove_friend(person uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  existing private.friendships;
begin
  if caller is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;

  select * into existing
  from private.friendships f
  where f.user_a = least(caller, person) and f.user_b = greatest(caller, person)
  for update;

  if not found then
    return;
  end if;

  if existing.status <> 'accepted' and existing.requested_by <> caller then
    -- A request *to* you: deleting it would let the sender see it vanish and ask again, so it
    -- counts as "Not now" instead.
    update private.friendships f
    set status = 'declined', answered_at = now()
    where f.user_a = existing.user_a and f.user_b = existing.user_b and f.status = 'pending';
    return;
  end if;

  delete from private.friendships f
  where f.user_a = existing.user_a and f.user_b = existing.user_b;

  -- Arrival bells between the two end with the friendship, unless a group still connects them.
  if existing.status = 'accepted' and not private.can_see_each_other(caller, person) then
    delete from public.arrival_alerts a
    where (a.follower_id = caller and a.friend_id = person)
       or (a.follower_id = person and a.friend_id = caller);
  end if;
end;
$$;

-- Your friends, with names, alphabetically.
create function public.my_friends()
returns table (person_id uuid, display_name text, friends_since timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select pr.id, pr.display_name, f.answered_at
  from private.friendships f
  join public.profiles pr
    on pr.id = case when f.user_a = (select auth.uid()) then f.user_b else f.user_a end
  where f.status = 'accepted'
    and (f.user_a = (select auth.uid()) or f.user_b = (select auth.uid()))
  order by lower(pr.display_name);
$$;

-- Open requests, newest first, with names only: 'incoming' (waiting for your answer) and
-- 'outgoing' (you sent it; shown as waiting even after a "Not now", until it expires).
create function public.my_friend_requests()
returns table (person_id uuid, display_name text, direction text, sent_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select
    pr.id,
    pr.display_name,
    case when f.requested_by = (select auth.uid()) then 'outgoing' else 'incoming' end,
    f.created_at
  from private.friendships f
  join public.profiles pr
    on pr.id = case when f.user_a = (select auth.uid()) then f.user_b else f.user_a end
  where (f.user_a = (select auth.uid()) or f.user_b = (select auth.uid()))
    and f.created_at > now() - interval '14 days'
    and (
      (f.requested_by = (select auth.uid()) and f.status in ('pending', 'declined'))
      or (f.requested_by <> (select auth.uid()) and f.status = 'pending')
    )
  order by f.created_at desc;
$$;

-- New functions are callable by everyone by default; only signed-in users may call these.
revoke execute on function public.my_friend_code() from public, anon;
revoke execute on function public.renew_friend_code() from public, anon;
revoke execute on function public.send_friend_request(text) from public, anon;
revoke execute on function public.answer_friend_request(uuid, boolean) from public, anon;
revoke execute on function public.remove_friend(uuid) from public, anon;
revoke execute on function public.my_friends() from public, anon;
revoke execute on function public.my_friend_requests() from public, anon;
grant execute on function public.my_friend_code() to authenticated;
grant execute on function public.renew_friend_code() to authenticated;
grant execute on function public.send_friend_request(text) to authenticated;
grant execute on function public.answer_friend_request(uuid, boolean) to authenticated;
grant execute on function public.remove_friend(uuid) to authenticated;
grant execute on function public.my_friends() to authenticated;
grant execute on function public.my_friend_requests() to authenticated;

-- Requests nobody accepted are deleted 14 days after they were sent (03:30 UTC, once a day).
-- Until then the functions above already treat them as gone.
select cron.schedule(
  'delete-expired-friend-requests',
  '30 3 * * *',
  $$delete from private.friendships where status <> 'accepted' and created_at <= now() - interval '14 days'$$
);


-- ===========================================================================
-- Friends count like a shared group for arrival bells and pings
--
-- Same functions as in the arrival-alert and ping migrations, with "shares a group" replaced by
-- "shares a group or is a friend". CREATE OR REPLACE keeps their grants.
-- ===========================================================================

create or replace function public.people_i_may_follow()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.id
  from private.my_people_ids() as m (id)
  where m.id <> (select auth.uid()) and private.may_follow((select auth.uid()), m.id);
$$;

create or replace function public.set_arrival_block(person uuid, blocked boolean)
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

  if not blocked then
    delete from public.arrival_alert_blocks b where b.owner_id = caller and b.blocked_id = person;
    return;
  end if;

  if person = caller or person not in (select private.my_people_ids()) then
    raise exception 'You can only block friends and people in your groups.' using errcode = '42501';
  end if;

  insert into public.arrival_alert_blocks (owner_id, blocked_id) values (caller, person)
  on conflict do nothing;
  delete from public.arrival_alerts a where a.follower_id = person and a.friend_id = caller;
end;
$$;

create or replace function public.set_arrival_alert(friend uuid, wanted boolean)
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

  if not wanted then
    delete from public.arrival_alerts a where a.follower_id = caller and a.friend_id = friend;
    return;
  end if;

  if friend = caller or friend not in (select private.my_people_ids()) then
    raise exception 'You can only follow friends and people in your groups.' using errcode = '42501';
  end if;
  if not private.may_follow(caller, friend) then
    -- The same answer for "switch off" and "blocked", so nobody can tell they were blocked.
    raise exception 'This friend has not allowed arrival notifications.' using errcode = '42501';
  end if;

  insert into public.arrival_alerts (follower_id, friend_id) values (caller, friend)
  on conflict do nothing;
end;
$$;

create or replace function public.claim_ping(sender uuid, recipient uuid)
returns table (result text, sender_name text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.can_see_each_other(sender, recipient) then
    return query select 'not_friends'::text, null::text;
    return;
  end if;

  if not exists (
    select 1 from public.presence p
    where p.user_id = recipient and p.status = 'at_uni' and p.updated_at > now() - interval '12 hours'
  ) then
    return query select 'not_here'::text, null::text;
    return;
  end if;

  if exists (
    select 1 from private.pings g
    where g.sender_id = sender and g.recipient_id = recipient and g.sent_at > now() - interval '10 minutes'
  ) then
    return query select 'too_soon'::text, null::text;
    return;
  end if;

  if (select count(*) from private.pings g where g.sender_id = sender and g.sent_at > now() - interval '1 hour') >= 10 then
    return query select 'too_many'::text, null::text;
    return;
  end if;

  insert into private.pings (sender_id, recipient_id) values (sender, recipient);
  return query select 'ok'::text, (select pr.display_name from public.profiles pr where pr.id = sender);
end;
$$;

create or replace function public.claim_arrival_notifications()
returns table (arriver_id uuid, arriver_name text, recipient_ids uuid[])
language plpgsql
security definer
set search_path = ''
as $$
declare
  arrival record;
  recipients uuid[];
begin
  for arrival in
    update private.arrivals ar
    set pending = false
    where ar.pending and ar.arrived_at > now() - interval '10 minutes'
    returning ar.user_id, ar.last_notified_at
  loop
    -- Left again, or went into ghost mode, before anyone was told.
    continue when not exists (
      select 1 from public.presence p where p.user_id = arrival.user_id and p.status = 'at_uni'
    );
    continue when arrival.last_notified_at > now() - interval '2 hours';

    -- Followers who may still follow them and still share a group with them or are still their
    -- friend (someone may have left or removed them since following).
    recipients := array(
      select f.follower_id
      from public.arrival_alerts f
      where f.friend_id = arrival.user_id
        and private.may_follow(f.follower_id, arrival.user_id)
        and private.can_see_each_other(f.follower_id, arrival.user_id)
    );
    continue when cardinality(recipients) = 0;

    update private.arrivals set last_notified_at = now() where user_id = arrival.user_id;
    return query
      select arrival.user_id, (select pr.display_name from public.profiles pr where pr.id = arrival.user_id), recipients;
  end loop;
end;
$$;

-- Unchanged from before, restated so this migration shows every grant it relies on.
revoke execute on function public.people_i_may_follow() from public, anon;
revoke execute on function public.set_arrival_block(uuid, boolean) from public, anon;
revoke execute on function public.set_arrival_alert(uuid, boolean) from public, anon;
revoke execute on function public.claim_ping(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.claim_arrival_notifications() from public, anon, authenticated;
grant execute on function public.people_i_may_follow() to authenticated;
grant execute on function public.set_arrival_block(uuid, boolean) to authenticated;
grant execute on function public.set_arrival_alert(uuid, boolean) to authenticated;
grant execute on function public.claim_ping(uuid, uuid) to service_role;
grant execute on function public.claim_arrival_notifications() to service_role;
