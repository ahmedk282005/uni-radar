-- Mensa dish ratings (#245, milestone 9 "Daily campus life"): rate the dish you ate today with
-- 1 to 5 stars, and see what everyone thought of each dish on the menu.
--
-- Rules:
--   - Only today's dishes (a Europe/Berlin day): the server sets the date itself, so nobody can
--     rate a dish they haven't had a chance to eat yet, or rewrite yesterday.
--   - One rating per person per dish per day. Rating again replaces it; 0 stars takes it back.
--   - Anonymous to everyone else: the app only ever gets averages and counts per dish, plus your
--     own stars. Nobody can ask who rated what (CLAUDE.md privacy rule 6 in spirit).
--   - No eating history: a rating says you were at the Mensa that day, so the person behind it is
--     only kept for the day itself (to let you change it and stop you voting twice). After the day
--     ends, an hourly job folds the day's ratings into anonymous totals per dish name (a sum and a
--     count, no people, no dates) and deletes them (privacy rule 2 in spirit).
--   - Dishes are named by the text the app shows (OpenMensa's name without the allergen codes).
--     The server has no menu of its own, so it can't check a name is real; a made-up name only
--     shows up if the Mensa ever serves a dish called that, and each person can rate at most 30
--     dishes a day.
--
-- Error codes the app can turn into its own words:
--   42501  not signed in
--   22023  stars not 0-5, or no dish name
--   54000  more than 30 dishes rated today


-- ===========================================================================
-- 1. Today's ratings (with the person, only until the day is over)
-- ===========================================================================

create table private.mensa_ratings (
  user_id uuid not null references auth.users (id) on delete cascade,
  -- The Mensa day (Europe/Berlin), set by rate_mensa_dish, never by the app.
  rated_on date not null,
  dish text not null check (char_length(dish) between 1 and 200),
  stars smallint not null check (stars between 1 and 5),
  primary key (user_id, rated_on, dish)
);

-- Averages are read per dish and day.
create index mensa_ratings_day_dish_idx on private.mensa_ratings (rated_on, dish);

alter table private.mensa_ratings enable row level security;
revoke all on table private.mensa_ratings from public, anon, authenticated;


-- ===========================================================================
-- 2. Anonymous totals of earlier days, per dish name
-- ===========================================================================

create table private.mensa_dish_totals (
  dish text primary key check (char_length(dish) between 1 and 200),
  stars_sum integer not null check (stars_sum >= 0),
  ratings integer not null check (ratings >= 0)
);

alter table private.mensa_dish_totals enable row level security;
revoke all on table private.mensa_dish_totals from public, anon, authenticated;


-- ===========================================================================
-- 3. Rating a dish
-- ===========================================================================

-- The Mensa's "today", whatever time zone the server runs in.
create function private.mensa_today()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Europe/Berlin')::date;
$$;

-- Only the functions below use it (they run as the owner).
revoke execute on function private.mensa_today() from public, anon, authenticated;

-- stars 1-5: your rating of `dish` today (replaces an earlier one); 0: take it back.
create function public.rate_mensa_dish(dish text, stars integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  today date := private.mensa_today();
  dish_name text := btrim(dish);
begin
  if caller is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if stars is null or stars not between 0 and 5 then
    raise exception 'stars must be 0 to 5' using errcode = '22023';
  end if;
  if dish_name is null or char_length(dish_name) not between 1 and 200 then
    raise exception 'dish name must be 1 to 200 characters' using errcode = '22023';
  end if;

  if stars = 0 then
    delete from private.mensa_ratings r
    where r.user_id = caller and r.rated_on = today and r.dish = dish_name;
    return;
  end if;

  -- Real menus have about ten dishes; the limit only stops someone filling the table with junk.
  -- Changing a rating you already gave is always allowed.
  if (select count(*) from private.mensa_ratings r
      where r.user_id = caller and r.rated_on = today and r.dish <> dish_name) >= 30 then
    raise exception 'too many dishes rated today' using errcode = '54000';
  end if;

  insert into private.mensa_ratings (user_id, rated_on, dish, stars)
  values (caller, today, dish_name, stars)
  on conflict on constraint mensa_ratings_pkey do update set stars = excluded.stars;
end;
$$;

revoke execute on function public.rate_mensa_dish(text, integer) from public, anon;
grant execute on function public.rate_mensa_dish(text, integer) to authenticated;


-- ===========================================================================
-- 4. Reading the ratings
-- ===========================================================================

-- For each dish asked about that has any rating: today's average and count, your own stars
-- today (null if you haven't rated it), and the average and count from earlier days. Averages
-- are rounded to one decimal. Never who rated what.
create function public.mensa_dish_ratings(dishes text[])
returns table (
  dish text,
  today_average numeric,
  today_count integer,
  my_stars smallint,
  earlier_average numeric,
  earlier_count integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  today date := private.mensa_today();
begin
  if caller is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  -- A day's menu is about fifteen dishes; more is a mistake or someone scraping.
  if dishes is null or cardinality(dishes) > 60 then
    raise exception 'ask about 0 to 60 dishes' using errcode = '22023';
  end if;

  return query
  with asked as (
    select distinct a.name from unnest(dishes) as a(name) where a.name is not null
  ),
  todays as (
    select r.dish as name, sum(r.stars)::integer as stars_sum, count(*)::integer as ratings,
      max(r.stars) filter (where r.user_id = caller) as mine
    from private.mensa_ratings r
    where r.rated_on = today and r.dish in (select name from asked)
    group by r.dish
  ),
  -- Folded totals, plus earlier days the hourly job hasn't folded in yet (just after midnight).
  earlier as (
    select e.name, sum(e.stars_sum)::integer as stars_sum, sum(e.ratings)::integer as ratings
    from (
      select t.dish as name, t.stars_sum, t.ratings
      from private.mensa_dish_totals t where t.dish in (select name from asked)
      union all
      select r.dish, r.stars::integer, 1
      from private.mensa_ratings r where r.rated_on < today and r.dish in (select name from asked)
    ) e
    group by e.name
  )
  select
    asked.name,
    case when td.ratings > 0 then round(td.stars_sum::numeric / td.ratings, 1) end,
    coalesce(td.ratings, 0),
    td.mine,
    case when er.ratings > 0 then round(er.stars_sum::numeric / er.ratings, 1) end,
    coalesce(er.ratings, 0)
  from asked
  left join todays td on td.name = asked.name
  left join earlier er on er.name = asked.name
  where td.ratings > 0 or er.ratings > 0;
end;
$$;

revoke execute on function public.mensa_dish_ratings(text[]) from public, anon;
grant execute on function public.mensa_dish_ratings(text[]) to authenticated;


-- ===========================================================================
-- 5. Forgetting who rated: earlier days become anonymous totals
-- ===========================================================================

create function private.fold_mensa_ratings()
returns void
language sql
set search_path = ''
as $$
  with moved as (
    delete from private.mensa_ratings r
    where r.rated_on < private.mensa_today()
    returning r.dish, r.stars
  )
  insert into private.mensa_dish_totals (dish, stars_sum, ratings)
  select m.dish, sum(m.stars)::integer, count(*)::integer
  from moved m
  group by m.dish
  on conflict (dish) do update
    set stars_sum = private.mensa_dish_totals.stars_sum + excluded.stars_sum,
        ratings = private.mensa_dish_totals.ratings + excluded.ratings;
$$;

revoke execute on function private.fold_mensa_ratings() from public, anon, authenticated;

-- Hourly, so yesterday's names are gone within an hour of midnight in Hamburg (in summer and
-- winter time alike).
select cron.schedule('fold-mensa-ratings', '7 * * * *', $$select private.fold_mensa_ratings()$$);


-- ===========================================================================
-- 6. "Download my data" (#162) includes your ratings
--
-- The whole function again (Postgres replaces functions whole); the only change is the
-- 'mensa_ratings_today' key. Grants stay as they were.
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

    -- Mensa ratings (#245): only today's carry your name; earlier days are anonymous totals.
    'mensa_ratings_today', coalesce((
      select jsonb_agg(jsonb_build_object('dish', r.dish, 'stars', r.stars, 'day', r.rated_on) order by r.dish)
      from private.mensa_ratings r where r.user_id = caller
    ), '[]'::jsonb),

    'feedback', coalesce((
      select jsonb_agg(jsonb_build_object('message', fb.message, 'sent_at', fb.created_at) order by fb.created_at)
      from public.feedback fb where fb.user_id = caller
    ), '[]'::jsonb)
  );
end;
$$;
