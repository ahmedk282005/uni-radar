-- Three small ways to make "Campus right now" livelier (owner, Dec 10: "I love them all"):
--   #283 Campus mood: one emoji for your day; the campus card shows today's counts ("12 ☕ · 5 😵").
--   #285 Mensa call: "I want Mensa at 12"; everyone sees how many want to go at each time.
--   #284 Early bird: a 🌅 crown for whoever has been at uni the longest today, until noon.
-- One migration (and one live push) because they share the same pattern and the data export.
--
-- Privacy:
--   - Mood and Mensa call: one row per person, overwritten, and only today's row counts (it is
--     deleted the next time anyone saves, so nothing older than a day stays). Everybody gets
--     numbers only, never who (privacy rule 6). Only people in Everyone ("Show me in Everyone" on)
--     are counted, like the campus number; ghost mode doesn't matter here because nothing says
--     where you are.
--   - Early bird: nothing is stored; it is worked out from presence.status_since (when your
--     current status began). Strangers never learn who it is (that would be an arrival time,
--     rule 6): only the early bird and people who can already see them (groups, friends) get an
--     answer. Ghost mode and "Show me in Everyone" off: never the early bird.
--   - Days are Berlin days, since the campus is in Hamburg.

-- ===========================================================================
-- 1. Campus mood (#283)
-- ===========================================================================

-- The moods to pick from. The same list, in the same order, is in the app
-- (src/features/campus/moods.ts; a unit test compares them).
create function private.campus_mood_choices()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['☕', '📚', '😵', '😴', '🎉', '😎'];
$$;
revoke execute on function private.campus_mood_choices() from public, anon, authenticated;

-- private.berlin_today() (today in Hamburg) comes from …_usage_numbers.sql.

create table private.day_moods (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  mood text not null check (mood = any (private.campus_mood_choices())),
  day date not null,
  set_at timestamptz not null default now()
);
alter table private.day_moods enable row level security;
revoke all on table private.day_moods from public, anon, authenticated;

-- Sets your mood for today, or clears it with null. Returns your mood (null when cleared).
create function public.set_my_campus_mood(new_mood text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
begin
  if caller is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;
  if new_mood is not null and not (new_mood = any (private.campus_mood_choices())) then
    raise exception 'Unknown mood.' using errcode = '22023';
  end if;

  -- Yesterday's moods go: only today's ever count.
  delete from private.day_moods where day < private.berlin_today();

  if new_mood is null then
    delete from private.day_moods where user_id = caller;
    return null;
  end if;

  insert into private.day_moods (user_id, mood, day, set_at)
  values (caller, new_mood, private.berlin_today(), now())
  on conflict (user_id) do update set mood = excluded.mood, day = excluded.day, set_at = excluded.set_at;
  return new_mood;
end;
$$;

-- Today's moods: how many people picked each one (only moods somebody picked), and yours.
-- `mine` is true on the row of your own mood, so the app needs one call.
create function public.campus_moods_today()
returns table (mood text, people integer, mine boolean)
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
    select m.mood, count(*)::integer, bool_or(m.user_id = caller)
    from private.day_moods m
    join public.profiles p on p.id = m.user_id
    where m.day = private.berlin_today()
      and (p.counted_on_campus or m.user_id = caller)
    group by m.mood
    order by array_position(private.campus_mood_choices(), m.mood);
end;
$$;

revoke execute on function public.set_my_campus_mood(text) from public, anon;
grant execute on function public.set_my_campus_mood(text) to authenticated;
revoke execute on function public.campus_moods_today() from public, anon;
grant execute on function public.campus_moods_today() to authenticated;

-- ===========================================================================
-- 2. Mensa call (#285)
-- ===========================================================================

-- The times to pick from (the Mensa serves lunch 11:00–14:00). Same list in
-- src/features/mensa/mensa-call.ts.
create function private.mensa_call_slots()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['11:30', '12:00', '12:30', '13:00', '13:30'];
$$;
revoke execute on function private.mensa_call_slots() from public, anon, authenticated;

create table private.mensa_calls (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  slot text not null check (slot = any (private.mensa_call_slots())),
  day date not null,
  set_at timestamptz not null default now()
);
alter table private.mensa_calls enable row level security;
revoke all on table private.mensa_calls from public, anon, authenticated;

-- "I want Mensa at 12:00" for today, or null to take it back. Returns your time (null if none).
create function public.set_my_mensa_call(new_slot text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
begin
  if caller is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;
  if new_slot is not null and not (new_slot = any (private.mensa_call_slots())) then
    raise exception 'Unknown time.' using errcode = '22023';
  end if;

  delete from private.mensa_calls where day < private.berlin_today();

  if new_slot is null then
    delete from private.mensa_calls where user_id = caller;
    return null;
  end if;

  insert into private.mensa_calls (user_id, slot, day, set_at)
  values (caller, new_slot, private.berlin_today(), now())
  on conflict (user_id) do update set slot = excluded.slot, day = excluded.day, set_at = excluded.set_at;
  return new_slot;
end;
$$;

-- Today's Mensa calls: how many want to go at each time (only times somebody picked), and yours.
create function public.mensa_calls_today()
returns table (slot text, people integer, mine boolean)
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
    select c.slot, count(*)::integer, bool_or(c.user_id = caller)
    from private.mensa_calls c
    join public.profiles p on p.id = c.user_id
    where c.day = private.berlin_today()
      and (p.counted_on_campus or c.user_id = caller)
    group by c.slot
    order by c.slot;
end;
$$;

revoke execute on function public.set_my_mensa_call(text) from public, anon;
grant execute on function public.set_my_mensa_call(text) to authenticated;
revoke execute on function public.mensa_calls_today() from public, anon;
grant execute on function public.mensa_calls_today() to authenticated;

-- ===========================================================================
-- 3. Early bird (#284)
-- ===========================================================================

-- Who has been at uni the longest today (since a Berlin-day start, status fresh, in Everyone, not
-- ghost), until noon. Returns that person's id only to themselves and to people who can already
-- see them (their groups and friends); everybody else gets no row. If the early bird leaves, the
-- next-longest takes over: nothing is kept.
create function public.early_bird_today()
returns table (user_id uuid)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  bird uuid;
begin
  if caller is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;

  if (now() at time zone 'Europe/Berlin')::time >= time '12:00' then
    return;
  end if;

  select s.user_id into bird
  from public.presence s
  join public.profiles p on p.id = s.user_id
  where s.status = 'at_uni'
    and s.updated_at > now() - interval '12 hours'
    and (s.status_since at time zone 'Europe/Berlin')::date = private.berlin_today()
    and p.counted_on_campus
  order by s.status_since, s.user_id
  limit 1;

  if bird is not null and (bird = caller or bird in (select private.my_people_ids())) then
    return query select bird;
  end if;
end;
$$;

revoke execute on function public.early_bird_today() from public, anon;
grant execute on function public.early_bird_today() to authenticated;

-- ===========================================================================
-- 4. "Download my data" (#162) gets today's mood and Mensa call
-- ===========================================================================
-- Same as before (…_missed_pings.sql) plus 'campus_mood_today' and 'mensa_call_today'. Grants stay.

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
        'free_until', s.free_until,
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

    -- Pings that came while no phone of yours had notifications on (#254): just the number.
    'missed_pings', (
      select jsonb_build_object('missed', m.missed, 'since', m.since, 'last_at', m.last_at)
      from private.missed_pings m where m.user_id = caller
    ),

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

    -- Study space reports (#222): only when you reported, from the limits log (deleted after an
    -- hour). The reports themselves carry no user id.
    'study_space_reports', coalesce((
      select jsonb_agg(jsonb_build_object('room', l.room, 'reported_at', l.reported_at) order by l.reported_at)
      from private.space_report_log l where l.user_id = caller
    ), '[]'::jsonb),

    -- Mensa ratings (#245): only today's carry your name; earlier days are anonymous totals.
    'mensa_ratings_today', coalesce((
      select jsonb_agg(jsonb_build_object('dish', r.dish, 'stars', r.stars, 'day', r.rated_on) order by r.dish)
      from private.mensa_ratings r where r.user_id = caller
    ), '[]'::jsonb),

    -- Today's campus mood and Mensa call (#283, #285): one row each, today only.
    'campus_mood_today', (
      select jsonb_build_object('mood', m.mood, 'day', m.day, 'set_at', m.set_at)
      from private.day_moods m where m.user_id = caller
    ),
    'mensa_call_today', (
      select jsonb_build_object('time', c.slot, 'day', c.day, 'set_at', c.set_at)
      from private.mensa_calls c where c.user_id = caller
    ),

    'feedback', coalesce((
      select jsonb_agg(jsonb_build_object('message', fb.message, 'sent_at', fb.created_at) order by fb.created_at)
      from public.feedback fb where fb.user_id = caller
    ), '[]'::jsonb)
  );
end;
$$;

