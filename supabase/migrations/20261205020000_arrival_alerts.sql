-- "Tell me when X arrives" (#25): a notification when a friend gets to uni.
--
-- Two opt-ins, both needed:
--   1. the friend allows it: profiles.arrival_alerts_allowed ("Tell friends when I arrive" in
--      Settings), off until they turn it on. Turning it off removes everyone following them.
--      They can also keep single people out (arrival_alert_blocks, the owner's idea): a blocked
--      person can't follow them and sees the same "not allowed" as when the switch is off,
--      never the word "blocked";
--   2. you ask for it, per friend: a row in arrival_alerts (the bell next to their name), only
--      for people you share a group with and only while they allow it.
-- Plus notifications turned on on your phone (push tokens), as for every notification.
--
-- What counts as an arrival: the status changing from "not at uni" to "at uni", whether by
-- automatic detection, the iPhone status link or the manual switch. Leaving ghost mode is not
-- an arrival (the person may have been there for hours), and nothing is ever sent while
-- someone is hidden: their status can't change then (ghost mode wins), and the sender checks
-- that they are still at uni. At most one notification per arrival, and none if the last one
-- went out less than 2 hours ago, so flickering at the campus edge can't spam anyone.
--
-- How it's sent: a trigger notes the arrival in private.arrivals (one row per person,
-- overwritten: no history). Whoever saved the status then calls the arrival-notify Edge
-- Function (the app after saving, the status-link function after an iPhone automation), which
-- calls claim_arrival_notifications and sends. The message says only that the friend arrived,
-- never where.


-- ===========================================================================
-- 1. The friend allows it
-- ===========================================================================

alter table public.profiles
  add column arrival_alerts_allowed boolean not null default false;

-- Readable like the rest of the profile (people in your groups), so the app knows whose bell
-- works. Only you can change yours (the existing "update their own profile" policy).
grant update (arrival_alerts_allowed) on table public.profiles to authenticated;


-- ===========================================================================
-- 2. Who follows whom
-- ===========================================================================

create table public.arrival_alerts (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  friend_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, friend_id),
  check (follower_id <> friend_id)
);

create index arrival_alerts_friend_id_idx on public.arrival_alerts (friend_id);

alter table public.arrival_alerts enable row level security;

revoke all on table public.arrival_alerts from anon, authenticated;
grant select on table public.arrival_alerts to authenticated;
grant select, insert, update, delete on table public.arrival_alerts to service_role;

-- Your own bells, and who follows you (Settings shows their names): nothing about anyone else.
create policy "People can see whom they follow and who follows them"
  on public.arrival_alerts for select
  to authenticated
  using (follower_id = (select auth.uid()) or friend_id = (select auth.uid()));

-- People someone keeps from following them. Only the person who blocks can see the list.
create table public.arrival_alert_blocks (
  owner_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (owner_id, blocked_id),
  check (owner_id <> blocked_id)
);

create index arrival_alert_blocks_blocked_id_idx on public.arrival_alert_blocks (blocked_id);

alter table public.arrival_alert_blocks enable row level security;

revoke all on table public.arrival_alert_blocks from anon, authenticated;
grant select on table public.arrival_alert_blocks to authenticated;
grant select, insert, update, delete on table public.arrival_alert_blocks to service_role;

create policy "People can see whom they block"
  on public.arrival_alert_blocks for select
  to authenticated
  using (owner_id = (select auth.uid()));

-- Whether `follower` may follow `friend` right now: the friend allows it and hasn't blocked
-- them. (Sharing a group is checked separately.)
create function private.may_follow(follower uuid, friend uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select p.arrival_alerts_allowed from public.profiles p where p.id = friend), false)
    and not exists (
      select 1 from public.arrival_alert_blocks b where b.owner_id = friend and b.blocked_id = follower
    );
$$;

revoke execute on function private.may_follow(uuid, uuid) from public, anon, authenticated;

-- For the bells: the people in your groups whose arrivals you may follow. Says nothing about
-- why someone isn't in it (switch off or blocked).
create function public.people_i_may_follow()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.id
  from private.my_group_member_ids() as m (id)
  where m.id <> (select auth.uid()) and private.may_follow((select auth.uid()), m.id);
$$;

revoke execute on function public.people_i_may_follow() from public, anon;
grant execute on function public.people_i_may_follow() to authenticated;

-- Settings → "Who may follow you": blocking someone also ends their follow at once.
create function public.set_arrival_block(person uuid, blocked boolean)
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

  if person = caller or person not in (select private.my_group_member_ids()) then
    raise exception 'You can only block people in your groups.' using errcode = '42501';
  end if;

  insert into public.arrival_alert_blocks (owner_id, blocked_id) values (caller, person)
  on conflict do nothing;
  delete from public.arrival_alerts a where a.follower_id = person and a.friend_id = caller;
end;
$$;

revoke execute on function public.set_arrival_block(uuid, boolean) from public, anon;
grant execute on function public.set_arrival_block(uuid, boolean) to authenticated;

-- The bell next to a friend's name. Following needs a shared group and the friend's OK.
create function public.set_arrival_alert(friend uuid, wanted boolean)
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

  if friend = caller or friend not in (select private.my_group_member_ids()) then
    raise exception 'You can only follow people in your groups.' using errcode = '42501';
  end if;
  if not private.may_follow(caller, friend) then
    -- The same answer for "switch off" and "blocked", so nobody can tell they were blocked.
    raise exception 'This friend has not allowed arrival notifications.' using errcode = '42501';
  end if;

  insert into public.arrival_alerts (follower_id, friend_id) values (caller, friend)
  on conflict do nothing;
end;
$$;

revoke execute on function public.set_arrival_alert(uuid, boolean) from public, anon;
grant execute on function public.set_arrival_alert(uuid, boolean) to authenticated;

-- Turning "Tell friends when I arrive" off ends every follow: turning it on again later
-- doesn't quietly bring old followers back.
create function private.forget_arrival_followers()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.arrival_alerts_allowed and not new.arrival_alerts_allowed then
    delete from public.arrival_alerts a where a.friend_id = new.id;
  end if;
  return null;
end;
$$;

revoke execute on function private.forget_arrival_followers() from public, anon, authenticated;

create trigger profiles_forget_arrival_followers
  after update of arrival_alerts_allowed on public.profiles
  for each row execute function private.forget_arrival_followers();


-- ===========================================================================
-- 3. Arrivals and sending
-- ===========================================================================

-- The latest arrival per person, overwritten each time (no history), plus when friends were
-- last told, for the 2-hour rule. Not reachable through the Data API.
create table private.arrivals (
  user_id uuid primary key references auth.users (id) on delete cascade,
  arrived_at timestamptz not null,
  -- True until an Edge Function has dealt with this arrival.
  pending boolean not null default true,
  last_notified_at timestamptz
);

alter table private.arrivals enable row level security;
revoke all on table private.arrivals from public, anon, authenticated;

-- Runs after every status change, whoever made it. SECURITY DEFINER because the person whose
-- status changed may not write private.arrivals themselves.
create function private.record_arrival()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status = 'not_at_uni' and new.status = 'at_uni' then
    insert into private.arrivals (user_id, arrived_at, pending) values (new.user_id, now(), true)
    on conflict (user_id) do update set arrived_at = now(), pending = true;
  end if;
  return null;
end;
$$;

revoke execute on function private.record_arrival() from public, anon, authenticated;

create trigger presence_record_arrival
  after update of status on public.presence
  for each row execute function private.record_arrival();

-- Edge Functions only: the arrivals of the last 10 minutes that haven't been dealt with, each
-- with the people to tell. Each arrival is handed out once, even to two calls at the same time
-- (the update locks the row). No row for arrivals that may not notify anyone.
create function public.claim_arrival_notifications()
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

    -- Followers who may still follow them and still share a group with them (someone may
    -- have left since following).
    recipients := array(
      select f.follower_id
      from public.arrival_alerts f
      where f.friend_id = arrival.user_id
        and private.may_follow(f.follower_id, arrival.user_id)
        and exists (
          select 1
          from public.group_members mine
          join public.group_members theirs on theirs.group_id = mine.group_id
          where mine.user_id = f.follower_id and theirs.user_id = arrival.user_id
        )
    );
    continue when cardinality(recipients) = 0;

    update private.arrivals set last_notified_at = now() where user_id = arrival.user_id;
    return query
      select arrival.user_id, (select pr.display_name from public.profiles pr where pr.id = arrival.user_id), recipients;
  end loop;
end;
$$;

revoke execute on function public.claim_arrival_notifications() from public, anon, authenticated;
grant execute on function public.claim_arrival_notifications() to service_role;
