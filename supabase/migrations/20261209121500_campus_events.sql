-- Campus events (#217, milestone 9 "Daily campus life"): what's on at TUHH this week, and who is
-- going. Events come from the AStA's public calendar (later also the newsletter and editors, #218),
-- imported by the `import-events` Edge Function; people say "I'm going".
--
-- Rules:
--   - Events are public information (a calendar anyone can subscribe to), so every signed-in
--     person may read them. Only the importer (service_role) writes them.
--   - "I'm going" is something you choose to share. Your groups and friends see your name (the
--     usual private.my_people_ids()); everyone else only ever gets a number (CLAUDE.md privacy
--     rule 6), and people who turned off "Show me in Everyone" aren't in strangers' numbers either.
--   - Nothing to do with location or detection: saying you're going stores no place and no status.
--   - No history: events and their "going" rows are deleted a day after the event ends.
--   - The importer reads a calendar at most once an hour, however many phones ask
--     (claim_event_import), so the AStA's server never gets more than that from us.
--
-- Error codes the app can turn into its own words:
--   42501  not signed in
--   P0002  no such event, or it's over


-- ===========================================================================
-- 1. Events
-- ===========================================================================

create table public.events (
  id uuid primary key default gen_random_uuid(),
  -- Where it came from: the AStA's calendar for now; the newsletter and editors later (#218).
  source text not null check (source in ('asta', 'newsletter', 'editor')),
  -- The source's own id for this event (a calendar's UID, plus the start for repeating ones), so
  -- a second import updates the row instead of adding it again.
  source_uid text not null check (char_length(source_uid) between 1 and 300),
  title text not null check (char_length(title) between 1 and 200),
  description text check (char_length(description) <= 2000),
  location text check (char_length(location) <= 200),
  url text check (url ~ '^https?://' and char_length(url) <= 500),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  all_day boolean not null default false,
  updated_at timestamptz not null default now(),
  constraint events_source_uid_key unique (source, source_uid),
  check (ends_at >= starts_at)
);

create index events_ends_at_idx on public.events (ends_at);

alter table public.events enable row level security;
revoke all on table public.events from public, anon, authenticated;
grant select on table public.events to authenticated;

-- A public calendar: everyone signed in reads all of it.
create policy "Signed-in people read campus events"
  on public.events for select
  to authenticated
  using (true);


-- ===========================================================================
-- 2. "I'm going"
-- ===========================================================================

create table public.event_going (
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create index event_going_user_id_idx on public.event_going (user_id);

alter table public.event_going enable row level security;
revoke all on table public.event_going from public, anon, authenticated;
grant select on table public.event_going to authenticated;

-- You see your own answers and those of your groups and friends, by name (the app joins
-- profiles, whose own policy says the same). Strangers' rows stay invisible: they only count in
-- event_going_counts().
create policy "Users see who of their groups and friends is going"
  on public.event_going for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or user_id in (select private.my_people_ids())
  );

-- Says (going = true) or takes back (false) "I'm going" for an event that isn't over yet.
-- Idempotent: saying it twice changes nothing.
create function public.set_event_going(event uuid, going boolean)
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

  if going then
    if not exists (select 1 from public.events e where e.id = event and e.ends_at > now()) then
      raise exception 'This event is over or no longer exists.' using errcode = 'P0002';
    end if;
    insert into public.event_going (event_id, user_id) values (event, caller)
    on conflict (event_id, user_id) do nothing;
  else
    delete from public.event_going g where g.event_id = event and g.user_id = caller;
  end if;
end;
$$;

revoke execute on function public.set_event_going(uuid, boolean) from public, anon;
grant execute on function public.set_event_going(uuid, boolean) to authenticated;

-- How many people are going to each event that isn't over: you, your groups and friends, and
-- everyone else who is in Everyone ("Show me in Everyone" on). Only numbers, never who. The app
-- names the people it can see (the policy above) and shows the rest as "+ 12".
-- SECURITY DEFINER because the policy hides strangers' rows.
create function public.event_going_counts()
returns table (event_id uuid, going integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
begin
  if caller is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;

  return query
    select g.event_id, count(*)::integer
    from public.event_going g
    join public.events e on e.id = g.event_id
    join public.profiles pr on pr.id = g.user_id
    where e.ends_at > now()
      and (
        g.user_id = caller
        or pr.counted_on_campus
        or g.user_id in (select private.my_people_ids())
      )
    group by g.event_id;
end;
$$;

revoke execute on function public.event_going_counts() from public, anon;
grant execute on function public.event_going_counts() to authenticated;


-- ===========================================================================
-- 3. The importer (Edge Function `import-events`, service_role only)
-- ===========================================================================

-- When each source was last read, so phones opening the events list can't make the importer
-- read a calendar more than once an hour. One row per source, overwritten.
create table private.event_imports (
  source text primary key,
  started_at timestamptz not null,
  finished_at timestamptz,
  event_count integer,
  error text
);

alter table private.event_imports enable row level security;
revoke all on table private.event_imports from public, anon, authenticated;

-- True (and noted) if `source` wasn't read in the last hour; false if it was, so the caller
-- skips it. Two phones asking at once: the row lock lets only one of them through.
create function public.claim_event_import(source text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  claimed boolean;
begin
  insert into private.event_imports as i (source, started_at)
  values (claim_event_import.source, now())
  on conflict on constraint event_imports_pkey do update
    set started_at = now(), finished_at = null, event_count = null, error = null
    where i.started_at < now() - interval '1 hour'
  returning true into claimed;
  return coalesce(claimed, false);
end;
$$;

-- Saves what the importer read from `source` for the time window it looked at: new events are
-- added, known ones updated (matched by source_uid), and events of that source inside the
-- window that the calendar no longer has (cancelled or moved) are deleted with their "going"
-- rows. `items` is a JSON array of objects with source_uid, title, description, location, url,
-- starts_at, ends_at and all_day. Returns how many events the source has in the window.
create function public.save_events(
  source text,
  items jsonb,
  window_start timestamptz,
  window_end timestamptz
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  saved integer;
begin
  if jsonb_typeof(items) <> 'array' then
    raise exception 'items must be a JSON array' using errcode = '22023';
  end if;

  insert into public.events as e
    (source, source_uid, title, description, location, url, starts_at, ends_at, all_day, updated_at)
  select
    save_events.source,
    x.source_uid,
    x.title,
    nullif(x.description, ''),
    nullif(x.location, ''),
    nullif(x.url, ''),
    x.starts_at,
    x.ends_at,
    coalesce(x.all_day, false),
    now()
  from jsonb_to_recordset(items) as x (
    source_uid text, title text, description text, location text, url text,
    starts_at timestamptz, ends_at timestamptz, all_day boolean
  )
  on conflict on constraint events_source_uid_key do update
    set title = excluded.title,
        description = excluded.description,
        location = excluded.location,
        url = excluded.url,
        starts_at = excluded.starts_at,
        ends_at = excluded.ends_at,
        all_day = excluded.all_day,
        updated_at = now();

  delete from public.events e
  where e.source = save_events.source
    and e.starts_at >= window_start
    and e.starts_at < window_end
    and e.source_uid not in (
      select x.source_uid from jsonb_to_recordset(items) as x (source_uid text)
    );

  select count(*)::integer into saved
  from public.events e
  where e.source = save_events.source and e.starts_at >= window_start and e.starts_at < window_end;

  update private.event_imports i
  set finished_at = now(), event_count = saved, error = null
  where i.source = save_events.source;

  return saved;
end;
$$;

-- When reading a source failed: keeps the reason for docs/OPERATIONS.md's checks. The claim
-- stays, so a broken calendar is tried again an hour later, not on every phone's request.
create function public.fail_event_import(source text, reason text)
returns void
language sql
security definer
set search_path = ''
as $$
  update private.event_imports i
  set finished_at = now(), error = left(reason, 500)
  where i.source = fail_event_import.source;
$$;

revoke execute on function public.claim_event_import(text) from public, anon, authenticated;
revoke execute on function public.save_events(text, jsonb, timestamptz, timestamptz) from public, anon, authenticated;
revoke execute on function public.fail_event_import(text, text) from public, anon, authenticated;
grant execute on function public.claim_event_import(text) to service_role;
grant execute on function public.save_events(text, jsonb, timestamptz, timestamptz) to service_role;
grant execute on function public.fail_event_import(text, text) to service_role;

-- No history: a day after an event ends it goes, and its "going" rows with it.
select cron.schedule(
  'delete-old-events',
  '30 4 * * *',
  $$delete from public.events where ends_at < now() - interval '1 day'$$
);

-- ===========================================================================
-- 4. "Download my data" (#162) includes the events you said you're going to
--
-- The whole function again (Postgres replaces functions whole); the only change is the
-- 'events_going' key. Grants stay as they were.
-- ===========================================================================

create or replace function public.export_my_data()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
begin
  if caller is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'format', 'campus-radar-data-export',
    'format_version', 1,
    'exported_at', now(),

    'account', (
      select jsonb_build_object(
        'user_id', u.id,
        'email', u.email,
        'email_confirmed_at', u.email_confirmed_at,
        'created_at', u.created_at,
        'last_sign_in_at', u.last_sign_in_at
      )
      from auth.users u where u.id = caller
    ),

    'profile', (
      select jsonb_build_object(
        'display_name', p.display_name,
        'avatar_url', p.avatar_url,
        'created_at', p.created_at,
        'arrival_alerts_allowed', p.arrival_alerts_allowed,
        'counted_on_campus', p.counted_on_campus
      )
      from public.profiles p where p.id = caller
    ),

    -- The one status row (no history is kept, so there is none to export).
    'presence', (
      select jsonb_build_object(
        'status', s.status,
        'building', s.building,
        'note', s.note,
        'note_set_at', s.note_set_at,
        'status_since', s.status_since,
        'updated_at', s.updated_at
      )
      from public.presence s where s.user_id = caller
    ),

    'everyone_avatar', (
      select jsonb_build_object('avatar', a.avatar, 'updated_at', a.updated_at)
      from private.everyone_avatars a where a.user_id = caller
    ),

    'groups', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', g.name,
        'joined_at', m.joined_at,
        'created_by_you', g.created_by = caller,
        'members', (select count(*) from public.group_members o where o.group_id = g.id)
      ) order by m.joined_at)
      from public.group_members m join public.groups g on g.id = m.group_id
      where m.user_id = caller
    ), '[]'::jsonb),

    -- Only since when: the code itself works like a key (anyone with it can send you a
    -- request), so it stays in the app.
    'friend_code_created_at', (
      select c.created_at from private.friend_codes c where c.user_id = caller
    ),

    'friends', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', o.display_name,
        'status', case
          when f.status = 'declined' and f.requested_by = caller then 'pending'
          else f.status
        end,
        'requested_by_you', f.requested_by = caller,
        'requested_at', f.created_at,
        'answered_at', case
          when f.status = 'declined' and f.requested_by = caller then null
          else f.answered_at
        end
      ) order by f.created_at)
      from private.friendships f
      join public.profiles o on o.id = case when f.user_a = caller then f.user_b else f.user_a end
      where caller in (f.user_a, f.user_b)
    ), '[]'::jsonb),

    'friend_request_notifications_sent', coalesce((
      select jsonb_agg(jsonb_build_object('to', o.display_name, 'sent_at', n.sent_at) order by n.sent_at)
      from private.friend_request_notifications n
      join public.profiles o on o.id = n.recipient_id
      where n.sender_id = caller
    ), '[]'::jsonb),

    'plans_created', coalesce((
      select jsonb_agg(jsonb_build_object(
        'title', pl.title,
        'group', g.name,
        'starts_at', pl.starts_at,
        'created_at', pl.created_at
      ) order by pl.created_at)
      from public.plans pl join public.groups g on g.id = pl.group_id
      where pl.created_by = caller
    ), '[]'::jsonb),

    'plan_answers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'plan', pl.title,
        'group', g.name,
        'answer', a.answer,
        'answered_at', a.answered_at
      ) order by a.answered_at)
      from public.plan_answers a
      join public.plans pl on pl.id = a.plan_id
      join public.groups g on g.id = pl.group_id
      where a.user_id = caller
    ), '[]'::jsonb),

    -- Whose arrivals you follow, who follows yours (the app shows both), and whom you keep out.
    'arrival_alerts_you_follow', coalesce((
      select jsonb_agg(jsonb_build_object('name', o.display_name, 'since', aa.created_at) order by aa.created_at)
      from public.arrival_alerts aa join public.profiles o on o.id = aa.friend_id
      where aa.follower_id = caller
    ), '[]'::jsonb),

    'arrival_alerts_following_you', coalesce((
      select jsonb_agg(jsonb_build_object('name', o.display_name, 'since', aa.created_at) order by aa.created_at)
      from public.arrival_alerts aa join public.profiles o on o.id = aa.follower_id
      where aa.friend_id = caller
    ), '[]'::jsonb),

    'arrival_alert_blocks', coalesce((
      select jsonb_agg(jsonb_build_object('name', o.display_name, 'since', b.created_at) order by b.created_at)
      from public.arrival_alert_blocks b join public.profiles o on o.id = b.blocked_id
      where b.owner_id = caller
    ), '[]'::jsonb),

    'last_arrival', (
      select jsonb_build_object('arrived_at', r.arrived_at, 'last_notified_at', r.last_notified_at)
      from private.arrivals r where r.user_id = caller
    ),

    -- Pings are deleted after an hour, so this holds at most the last hour.
    'pings_sent', coalesce((
      select jsonb_agg(jsonb_build_object('to', coalesce(o.display_name, '?'), 'sent_at', pg.sent_at) order by pg.sent_at)
      from private.pings pg left join public.profiles o on o.id = pg.recipient_id
      where pg.sender_id = caller
    ), '[]'::jsonb),

    'pings_received', coalesce((
      select jsonb_agg(jsonb_build_object('from', coalesce(o.display_name, '?'), 'sent_at', pg.sent_at) order by pg.sent_at)
      from private.pings pg left join public.profiles o on o.id = pg.sender_id
      where pg.recipient_id = caller
    ), '[]'::jsonb),

    'push_tokens', coalesce((
      select jsonb_agg(jsonb_build_object(
        'token', left(t.token, 22) || '…',
        'platform', t.platform,
        'updated_at', t.updated_at
      ) order by t.updated_at)
      from private.push_tokens t where t.user_id = caller
    ), '[]'::jsonb),

    'status_link', (
      select jsonb_build_object('created_at', l.created_at)
      from private.status_links l where l.user_id = caller
    ),

    'failed_invite_code_attempts', coalesce((
      select jsonb_agg(i.failed_at order by i.failed_at)
      from private.invite_code_failures i where i.user_id = caller
    ), '[]'::jsonb),

    -- Campus events you said you're going to (#217).
    'events_going', coalesce((
      select jsonb_agg(jsonb_build_object('event', e.title, 'starts_at', e.starts_at, 'said_at', g.created_at)
        order by e.starts_at)
      from public.event_going g join public.events e on e.id = g.event_id where g.user_id = caller
    ), '[]'::jsonb),

    'feedback', coalesce((
      select jsonb_agg(jsonb_build_object('message', fb.message, 'sent_at', fb.created_at) order by fb.created_at)
      from public.feedback fb where fb.user_id = caller
    ), '[]'::jsonb)
  );
end;
$$;
