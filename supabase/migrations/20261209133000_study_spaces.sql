-- Study spaces live (#222, milestone 9 "Daily campus life"): how full the learning rooms are
-- right now, from quick reports by students ("Lots of space · A few seats · Full").
--
-- Rules:
--   - Anonymous: a report stores the room, the answer and the time, never who sent it. Readers get
--     the time rounded down to the minute, so a report can't be matched to the moment someone was
--     seen tapping their phone.
--   - No history: reports are deleted 45 minutes after they were sent (older ones say nothing
--     about a room right now anyway).
--   - Against trolls, kept in a private log that is deleted after an hour, like pings:
--       * only people at uni can report ("at uni" and refreshed in the last 12 hours, like the
--         radar; ghost mode is "hidden", so it can't report either);
--       * one report per room every 10 minutes, and 6 per person per hour.
--   - The list of rooms lives in the app (src/features/study-spaces/rooms.ts), so a new room is an
--     app update, not a database change. The database only checks that a room id looks like one;
--     the app ignores ids it doesn't know.
--   - Nothing to do with location: a report sends no position and changes no status.
--
-- Error codes the app can turn into its own words:
--   42501  not signed in
--   22023  not a room id or not an answer the app offers


-- ===========================================================================
-- 1. Reports (no user id)
-- ===========================================================================

create table private.space_reports (
  room text not null check (room ~ '^[a-z0-9-]{1,40}$'),
  level text not null check (level in ('lots', 'few', 'full')),
  reported_at timestamptz not null default now()
);

create index space_reports_reported_at_idx on private.space_reports (reported_at);

alter table private.space_reports enable row level security;
revoke all on table private.space_reports from public, anon, authenticated;


-- ===========================================================================
-- 2. Who reported when, only for the limits (deleted after an hour)
-- ===========================================================================

create table private.space_report_log (
  user_id uuid not null references auth.users (id) on delete cascade,
  room text not null,
  reported_at timestamptz not null default now()
);

create index space_report_log_user_id_reported_at_idx on private.space_report_log (user_id, reported_at);

alter table private.space_report_log enable row level security;
revoke all on table private.space_report_log from public, anon, authenticated;


-- ===========================================================================
-- 3. Reporting
--
-- Returns ok, not_at_uni, too_soon (this room in the last 10 minutes) or too_many (6 in the last
-- hour), so the app can say why in its own words.
-- ===========================================================================

create function public.report_study_space(room text, level text)
returns text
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

  if room is null or room !~ '^[a-z0-9-]{1,40}$' or level is null or level not in ('lots', 'few', 'full') then
    raise exception 'Unknown room or answer.' using errcode = '22023';
  end if;

  -- Two taps at once from the same person must not both slip under the limits.
  perform pg_advisory_xact_lock(hashtext('space_report:' || caller::text));

  if not exists (
    select 1 from public.presence p
    where p.user_id = caller and p.status = 'at_uni' and p.updated_at > now() - interval '12 hours'
  ) then
    return 'not_at_uni';
  end if;

  if exists (
    select 1 from private.space_report_log l
    where l.user_id = caller and l.room = report_study_space.room and l.reported_at > now() - interval '10 minutes'
  ) then
    return 'too_soon';
  end if;

  if (
    select count(*) from private.space_report_log l
    where l.user_id = caller and l.reported_at > now() - interval '1 hour'
  ) >= 6 then
    return 'too_many';
  end if;

  insert into private.space_report_log (user_id, room) values (caller, report_study_space.room);
  insert into private.space_reports (room, level) values (report_study_space.room, report_study_space.level);
  return 'ok';
end;
$$;

revoke execute on function public.report_study_space(text, text) from public, anon;
grant execute on function public.report_study_space(text, text) to authenticated;


-- ===========================================================================
-- 4. Reading: the last 45 minutes, newest first, time rounded down to the minute
-- ===========================================================================

create function public.study_space_reports()
returns table (room text, level text, reported_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;

  return query
    select r.room, r.level, date_trunc('minute', r.reported_at)
    from private.space_reports r
    where r.reported_at > now() - interval '45 minutes'
    order by r.reported_at desc;
end;
$$;

revoke execute on function public.study_space_reports() from public, anon;
grant execute on function public.study_space_reports() to authenticated;


-- ===========================================================================
-- 5. No history
-- ===========================================================================

select cron.schedule(
  'delete-old-space-reports',
  '*/5 * * * *',
  $$delete from private.space_reports where reported_at < now() - interval '45 minutes'$$
);

select cron.schedule(
  'delete-old-space-report-log',
  '*/15 * * * *',
  $$delete from private.space_report_log where reported_at < now() - interval '1 hour'$$
);


-- ===========================================================================
-- 6. "Download my data" (#162) includes when you reported a study space
--
-- The whole function again (Postgres replaces functions whole); the only change is the
-- 'study_space_reports' key. Grants stay as they were.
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

    'feedback', coalesce((
      select jsonb_agg(jsonb_build_object('message', fb.message, 'sent_at', fb.created_at) order by fb.created_at)
      from public.feedback fb where fb.user_id = caller
    ), '[]'::jsonb)
  );
end;
$$;
