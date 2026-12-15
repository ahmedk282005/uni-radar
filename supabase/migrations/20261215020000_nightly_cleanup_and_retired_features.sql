-- Repo review (#358, 15 December 2026): delete overdue records every night, and take two retired
-- features off the server.
--
-- 1. Wrong group and friend codes were deleted only when the same person typed a wrong code again,
--    and yesterday's campus moods only when somebody set a new mood, so some rows stayed for days.
--    The privacy policy says "one day" and "today only": a nightly job now makes that true for
--    everyone.
-- 2. Study spaces (#222) and the Mensa call (#285) left the app on 11 December, but their functions
--    still answered any signed-in account and their tables stayed. Both go, with their cron jobs,
--    and "Download my data" stops listing them. The Shortcuts status links stay until #137.
--
-- Order matters: the export stops reading the tables before they are dropped (PL/pgSQL bodies are
-- only checked when they run, so a dropped table would break "Download my data" silently).

-- ===========================================================================
-- 1. Nightly clean-up
-- ===========================================================================

-- The limits only look at the last hour (join_group, send_friend_request), so a day is plenty.
-- Moods count for today only (campus_moods_today); yesterday's are just leftovers.
-- private.berlin_today() (today in Hamburg) comes from …_usage_numbers.sql.
create function private.delete_overdue_records()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from private.invite_code_failures f where f.failed_at < now() - interval '1 day';
  delete from private.day_moods m where m.day < private.berlin_today();
$$;

revoke execute on function private.delete_overdue_records() from public, anon, authenticated;

-- 03:45 UTC is 04:45 or 05:45 in Hamburg: after midnight there all year, next to the other
-- nightly jobs (03:23 reports, 03:30 friend requests, 04:23 missed pings, 04:30 events).
select cron.schedule('delete-overdue-records', '45 3 * * *', $$select private.delete_overdue_records()$$);

-- ===========================================================================
-- 2. "Download my data" (#162) without study spaces and the Mensa call
-- ===========================================================================
-- Same as before (…_terms_acceptances.sql) minus 'study_space_reports' and 'mensa_call_today'.
-- Grants stay.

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

    -- Mensa ratings (#245): only today's carry your name; earlier days are anonymous totals.
    'mensa_ratings_today', coalesce((
      select jsonb_agg(jsonb_build_object('dish', r.dish, 'stars', r.stars, 'day', r.rated_on) order by r.dish)
      from private.mensa_ratings r where r.user_id = caller
    ), '[]'::jsonb),

    -- Today's campus mood (#283): one row, today only.
    'campus_mood_today', (
      select jsonb_build_object('mood', m.mood, 'day', m.day, 'set_at', m.set_at)
      from private.day_moods m where m.user_id = caller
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

-- ===========================================================================
-- 3. Study spaces (#222) and the Mensa call (#285) leave the server
-- ===========================================================================

-- Their clean-up jobs first (by id, so a missing job is no error).
select cron.unschedule(j.jobid)
from cron.job j
where j.jobname in ('delete-old-space-reports', 'delete-old-space-report-log');

drop function public.report_study_space(text, text);
drop function public.study_space_reports();
drop table private.space_reports;
drop table private.space_report_log;

drop function public.set_my_mensa_call(text);
drop function public.mensa_calls_today();
-- The table's check uses the list of times, so the table goes before the list.
drop table private.mensa_calls;
drop function private.mensa_call_slots();
