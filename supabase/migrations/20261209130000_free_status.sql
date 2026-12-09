-- "I'm free" (#221): one tap tells your friends you have time between lectures, for 30 minutes,
-- an hour or two. The radar shows "free till 13:30" next to your name until then.
--
-- Privacy:
--   - one timestamp per person, a column of the presence row: setting it again overwrites it, so
--     there is no history (CLAUDE.md privacy rule 2). No position, just "until when";
--   - only while at uni, like the note: leaving campus, going ghost or any other status deletes
--     it, whatever the app sends (trigger + constraint below). A hidden person never shows as
--     free (privacy rule 4);
--   - readable exactly like presence: you, your groups and your friends. People in "Everyone"
--     never see it: their functions (campus count, avatars) only return numbers and emojis.
-- A time that has passed is simply ignored by the app; the trigger also tidies it away at the
-- row's next update (detection refreshes it while you're on campus).

alter table public.presence
  add column free_until timestamptz;

-- A second lock in case the trigger is ever changed: the table itself refuses "free" outside
-- "at uni".
alter table public.presence
  add constraint presence_free_only_at_uni check (status = 'at_uni' or free_until is null);

-- Replaces the function from the presence_notes migration: same timestamps and note rules as
-- before, plus the free rule.
create or replace function private.set_presence_timestamps()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();

  if new.status is distinct from old.status then
    new.status_since = now();
  else
    -- Only this trigger decides status_since, even for an admin editing the row.
    new.status_since = old.status_since;
  end if;

  -- A note belongs to being at uni today. Anything else removes it.
  if new.status <> 'at_uni' then
    new.note = null;
  end if;

  if new.note is null then
    new.note_set_at = null;
  elsif new.note is distinct from old.note then
    new.note_set_at = now();
  else
    new.note_set_at = old.note_set_at;
  end if;

  -- "I'm free" (#221) only while at uni, and a time that has passed is gone.
  if new.status <> 'at_uni' or new.free_until <= now() then
    new.free_until = null;
  end if;

  return new;
end;
$$;

-- The one way to set or end "I'm free". A function rather than a column grant, so the app can
-- only pick one of the offered lengths (no "free for a week") and only while at uni.
--   minutes = 30, 60 or 120: free from now for that long (replaces an earlier time);
--   minutes = 0: not free any more.
-- Returns false when nothing changed because you're not at uni (or in ghost mode).
create function public.set_free(minutes integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
begin
  if caller is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if minutes is null or minutes not in (0, 30, 60, 120) then
    raise exception 'minutes must be 0, 30, 60 or 120' using errcode = '22023';
  end if;

  update public.presence
  set free_until = case when minutes = 0 then null else now() + make_interval(mins => minutes) end
  where user_id = caller and status = 'at_uni';

  return found;
end;
$$;

revoke execute on function public.set_free(integer) from public, anon;
grant execute on function public.set_free(integer) to authenticated;

-- "Download my data" (#162) includes it too. The whole function again (Postgres replaces
-- functions whole); the only change is 'free_until' in 'presence'. Grants stay as they were.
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

    'feedback', coalesce((
      select jsonb_agg(jsonb_build_object('message', fb.message, 'sent_at', fb.created_at) order by fb.created_at)
      from public.feedback fb where fb.user_id = caller
    ), '[]'::jsonb)
  );
end;
$$;
