-- Report a person or a plan, and block a person (#173, public launch). App stores ask for this
-- in apps where people share content (App Review guideline 1.2), and with Everyone and flyers
-- people who don't know each other meet in the app.
--
-- Reports (owner's pick, Dec 10: each report is also emailed to the app mailbox):
--   - Write-only for the app, like feedback: report_person() / report_plan() store who reported,
--     whom or what, a reason, an optional short text and a copy of what the reporter saw (name +
--     note, or the plan's title), because the person may change it afterwards.
--   - You can only report people you have some connection with (a shared group, a friendship or
--     a friend request either way) and plans of your groups: Everyone is anonymous, so there is
--     no name there to report.
--   - At most 10 reports a day per person. Deleted after 90 days (nightly).
--   - The app then calls the `report-email` Edge Function, which claims the report once
--     (claim_report_email, service_role only) and emails it to the app mailbox.
--
-- Blocks:
--   - block_person() ends a friendship or friend request between the two at once, and they can't
--     send each other new requests (the sender sees "Request sent" as always, never accepted).
--   - The blocked person can no longer ping you or follow your arrivals; a ping looks to them as
--     if you weren't at uni, so the block isn't given away.
--   - A shared group still shows both to each other: groups are shared spaces (leave the group,
--     or ask its members, to stop that). The app says so when blocking.
--   - Only the blocker sees their list (my_blocked_people) and can unblock.

-- ===========================================================================
-- Tables
-- ===========================================================================

create table private.reports (
  id bigint generated always as identity primary key,
  -- Kept when the reporter deletes their account: the report is about someone else.
  reporter_id uuid references public.profiles (id) on delete set null,
  -- Exactly one of the two. A deleted account or plan takes its reports with it.
  reported_user_id uuid references public.profiles (id) on delete cascade,
  reported_plan_id bigint references public.plans (id) on delete set null,
  reason text not null check (reason in ('offensive', 'harassment', 'spam', 'other')),
  details text check (char_length(details) <= 500),
  -- What the reporter saw: name and note, or the plan's title (and its poster's name).
  shown_text text not null,
  created_at timestamptz not null default now(),
  emailed_at timestamptz,
  check (num_nonnulls(reported_user_id, reported_plan_id) <= 1)
);

create index reports_reporter_id_idx on private.reports (reporter_id);
create index reports_reported_user_id_idx on private.reports (reported_user_id);
create index reports_reported_plan_id_idx on private.reports (reported_plan_id);

alter table private.reports enable row level security;
revoke all on table private.reports from public, anon, authenticated;

create table private.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create index blocks_blocked_id_idx on private.blocks (blocked_id);

alter table private.blocks enable row level security;
revoke all on table private.blocks from public, anon, authenticated;

-- Whether either of the two blocked the other.
create function private.is_blocked_between(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.blocks k
    where (k.blocker_id = a and k.blocked_id = b) or (k.blocker_id = b and k.blocked_id = a)
  );
$$;

revoke execute on function private.is_blocked_between(uuid, uuid) from public, anon, authenticated;

-- ===========================================================================
-- Reporting
-- ===========================================================================

-- Shared checks for both kinds of report: signed in, a known reason, at most 10 a day.
create function private.check_report(caller uuid, reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if caller is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;
  if reason is null or reason not in ('offensive', 'harassment', 'spam', 'other') then
    raise exception 'Unknown reason.' using errcode = '22023';
  end if;
  if (
    select count(*) from private.reports r
    where r.reporter_id = caller and r.created_at > now() - interval '1 day'
  ) >= 10 then
    raise exception 'Too many reports today.' using errcode = 'UR429';
  end if;
end;
$$;

revoke execute on function private.check_report(uuid, text) from public, anon, authenticated;

-- Report a person you're connected with. Returns the report's id, for the email.
create function public.report_person(person uuid, reason text, details text default null)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  shown text;
  new_id bigint;
begin
  perform private.check_report(caller, reason);

  if person is null or person = caller or not (
    private.can_see_each_other(caller, person)
    or exists (
      select 1 from private.friendships f
      where f.user_a = least(caller, person) and f.user_b = greatest(caller, person)
    )
  ) then
    raise exception 'You can only report people you know in the app.' using errcode = '42501';
  end if;

  select concat_ws(' · ', pr.display_name, nullif(btrim(p.note), ''))
  into shown
  from public.profiles pr
  left join public.presence p on p.user_id = pr.id
  where pr.id = person;

  insert into private.reports (reporter_id, reported_user_id, reason, details, shown_text)
  values (caller, person, reason, nullif(btrim(details), ''), coalesce(shown, ''))
  returning id into new_id;
  return new_id;
end;
$$;

-- Report a plan in one of your groups.
create function public.report_plan(plan bigint, reason text, details text default null)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  shown text;
  poster uuid;
  new_id bigint;
begin
  perform private.check_report(caller, reason);

  select concat(pl.title, ' (', pr.display_name, ')'), pl.created_by
  into shown, poster
  from public.plans pl
  join public.profiles pr on pr.id = pl.created_by
  join public.group_members m on m.group_id = pl.group_id and m.user_id = caller
  where pl.id = plan;

  if not found or poster = caller then
    raise exception 'You can only report plans in your groups.' using errcode = '42501';
  end if;

  insert into private.reports (reporter_id, reported_user_id, reported_plan_id, reason, details, shown_text)
  values (caller, null, plan, reason, nullif(btrim(details), ''), shown)
  returning id into new_id;
  return new_id;
end;
$$;

revoke execute on function public.report_person(uuid, text, text) from public, anon;
grant execute on function public.report_person(uuid, text, text) to authenticated;
revoke execute on function public.report_plan(bigint, text, text) from public, anon;
grant execute on function public.report_plan(bigint, text, text) to authenticated;

-- For the `report-email` Edge Function: hands a report out once, only to the person who made
-- it, within 10 minutes. Returns nothing otherwise.
create function public.claim_report_email(report bigint, caller uuid)
returns table (
  id bigint,
  kind text,
  reason text,
  details text,
  shown_text text,
  reported_user_id uuid,
  reported_plan_id bigint,
  reporter_id uuid,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  return query
    update private.reports r
    set emailed_at = now()
    where r.id = report
      and r.reporter_id = caller
      and r.emailed_at is null
      and r.created_at > now() - interval '10 minutes'
    returning r.id,
      case when r.reported_plan_id is not null then 'plan' else 'person' end,
      r.reason, r.details, r.shown_text, r.reported_user_id, r.reported_plan_id, r.reporter_id,
      r.created_at;
end;
$$;

revoke execute on function public.claim_report_email(bigint, uuid) from public, anon, authenticated;
grant execute on function public.claim_report_email(bigint, uuid) to service_role;

-- Reports are kept 90 days.
create function private.delete_old_reports()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from private.reports r where r.created_at < now() - interval '90 days';
$$;

revoke execute on function private.delete_old_reports() from public, anon, authenticated;

select cron.schedule('delete-old-reports', '23 3 * * *', $$select private.delete_old_reports()$$);

-- ===========================================================================
-- Blocking
-- ===========================================================================

create function public.block_person(person uuid)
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
  if person is null or person = caller or not exists (select 1 from public.profiles pr where pr.id = person) then
    raise exception 'Unknown person.' using errcode = 'P0002';
  end if;

  insert into private.blocks (blocker_id, blocked_id) values (caller, person)
  on conflict do nothing;

  -- Friendship or request, either way, ends now. New requests are stopped in send_friend_request.
  delete from private.friendships f
  where f.user_a = least(caller, person) and f.user_b = greatest(caller, person);

  -- They can't follow your arrivals any more (and you stop following theirs).
  insert into public.arrival_alert_blocks (owner_id, blocked_id) values (caller, person)
  on conflict do nothing;
  delete from public.arrival_alerts a
  where (a.follower_id = caller and a.friend_id = person)
     or (a.follower_id = person and a.friend_id = caller);
end;
$$;

-- Unblocking only lifts the block: an ended friendship stays ended, and the arrival block
-- stays in "Who may follow you", where it can be lifted on its own.
create function public.unblock_person(person uuid)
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
  delete from private.blocks k where k.blocker_id = caller and k.blocked_id = person;
end;
$$;

create function public.my_blocked_people()
returns table (person_id uuid, display_name text, blocked_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select k.blocked_id, pr.display_name, k.created_at
  from private.blocks k
  join public.profiles pr on pr.id = k.blocked_id
  where k.blocker_id = (select auth.uid())
  order by k.created_at desc;
$$;

revoke execute on function public.block_person(uuid) from public, anon;
grant execute on function public.block_person(uuid) to authenticated;
revoke execute on function public.unblock_person(uuid) from public, anon;
grant execute on function public.unblock_person(uuid) to authenticated;
revoke execute on function public.my_blocked_people() from public, anon;
grant execute on function public.my_blocked_people() to authenticated;

-- ===========================================================================
-- Blocks in the existing functions
-- ===========================================================================

-- Pings: a blocked sender is told the recipient isn't at uni, which gives nothing away.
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

  if private.is_blocked_between(sender, recipient) or not exists (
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

-- Friend requests between two people where either blocked the other: the sender sees "Request
-- sent" like any request (with the right name), but nothing is stored and nothing is sent.
-- Everything else is unchanged from 20261207234545_friends.sql.
create or replace function public.send_friend_request(code text)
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

  if private.is_blocked_between(caller, other) then
    return query
      select other, pr.display_name, 'pending'::text
      from public.profiles pr
      where pr.id = other;
    return;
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
