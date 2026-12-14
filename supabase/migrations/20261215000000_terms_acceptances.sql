-- Proof that someone agreed to the terms of use (#174).
--
-- The app first remembered the agreement only on the phone. A university, a store or a lawyer may
-- ask "can you show that this person accepted the terms?", so the server now keeps one row per
-- person: the version of the terms (the date in TERMS_VERSION, src/features/terms/terms.ts), when
-- they first accepted anything, and when they accepted this version.
--
-- It holds no more than the app already knew: no IP address, no device. It is deleted with the
-- account (on delete cascade) and part of "Download my data" (export_my_data below).
-- Nobody reads the table from the app: accept_terms() writes it, export_my_data() hands the
-- person their own row back.

create table private.terms_acceptances (
  user_id uuid primary key references auth.users (id) on delete cascade,
  version text not null check (version ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  first_accepted_at timestamptz not null default now(),
  accepted_at timestamptz not null default now()
);

alter table private.terms_acceptances enable row level security;
revoke all on table private.terms_acceptances from public, anon, authenticated, service_role;
-- No policies: only the database owner (the dashboard) and the security definer functions below
-- can reach it.

-- Called by the app when someone taps "I agree", and again on the next open by phones that
-- agreed before this existed (the phone knows it accepted, the server doesn't yet). The version
-- must look like a date (the check above), and a version never goes backwards: an old app can't
-- overwrite a newer acceptance.
create function public.accept_terms(p_version text)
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

  insert into private.terms_acceptances as t (user_id, version)
  values (caller, p_version)
  on conflict (user_id) do update
    set version = excluded.version, accepted_at = now()
    where t.version < excluded.version;
end;
$$;

revoke execute on function public.accept_terms(text) from public, anon;
grant execute on function public.accept_terms(text) to authenticated;

-- ===========================================================================
-- "Download my data" (#162) gets the terms you agreed to
-- ===========================================================================
-- Same as before (…_campus_mood_mensa_call_early_bird.sql) plus 'terms_accepted'. Grants stay.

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

    -- The terms of use you agreed to (#174): which version and when.
    'terms_accepted', (
      select jsonb_build_object('version', t.version, 'first_accepted_at', t.first_accepted_at, 'accepted_at', t.accepted_at)
      from private.terms_acceptances t where t.user_id = caller
    ),

    'feedback', coalesce((
      select jsonb_agg(jsonb_build_object('message', fb.message, 'sent_at', fb.created_at) order by fb.created_at)
      from public.feedback fb where fb.user_id = caller
    ), '[]'::jsonb)
  );
end;
$$;
