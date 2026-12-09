-- Usage numbers without tracking anyone (#175).
--
-- To show TUHH (and ourselves) whether people use the app we need a few numbers over time: how
-- many people open it each day and each week, how many are at uni with it, sign-ups, how many
-- still use it four weeks after signing up, and how many plans happen. No analytics library and
-- nothing sent to another company: the database counts it itself.
--
-- What is stored:
--   - private.usage_daily: one row per day with only numbers. No user ids, no per-person events,
--     so the history it builds up says nothing about any one person.
--   - private.last_active: per person, the last day they opened the app and the last day they
--     were at uni. Two dates, overwritten (no history, like presence), deleted with the account.
--     Needed because "people this week" and "still here after four weeks" can't be counted from
--     daily totals alone (the same person would be counted on every day they came).
--
-- What counts as "active" (the issue asked to decide): opening the app, i.e. it came to the
-- front on the phone. presence.updated_at alone would also count phones that only run detection
-- in the background, which says "installed", not "used". Being at uni is counted separately,
-- because for a campus app that is a use of its own (friends see you without you opening it).
--
-- Days are Europe/Berlin days. Nobody can read any of this from the app; the numbers are read in
-- the Supabase dashboard (docs/OPERATIONS.md, "Usage numbers").


-- ===========================================================================
-- 1. Tables
-- ===========================================================================

create table private.usage_daily (
  day date primary key,

  -- Counted as it happens.
  sign_ups integer not null default 0,
  accounts_deleted integer not null default 0,
  -- People who opened the app that day (each person once a day).
  opened integer not null default 0,
  -- People who were at uni that day, from detection, the switch or an iPhone automation (each
  -- person once a day). Ghost mode is never "at uni", so it is never counted.
  at_uni integer not null default 0,
  -- Plans for that day that took place (not called off), and how many of them got at least two
  -- "I'm in" (the person who posts a plan is in straight away, so: at least one more). Counted
  -- when the clean-up job deletes them, i.e. with their final answers.
  plans integer not null default 0,
  plans_with_two_in integer not null default 0,

  -- Read by the hourly check (section 4). Each check overwrites them, so the last check of the
  -- day (23:59) leaves the final value. Null when no check ran that day.
  accounts integer,
  -- People who opened the app on at least one of the 7 (28) days up to and including this day.
  opened_7d integer,
  opened_28d integer,
  -- People who were at uni on at least one of the 7 days up to and including this day.
  at_uni_7d integer,
  -- The most people at uni at the same time, from the hourly checks.
  peak_at_uni integer,
  -- Four-week retention: people who signed up exactly 28 days earlier (from that day's sign_ups,
  -- so accounts deleted since count as gone, not as missing), and how many of them opened the
  -- app on at least one of the last 7 days (days 22–28 after signing up). Null when that day is
  -- from before these numbers existed.
  week4_cohort integer,
  week4_opened integer
);

alter table private.usage_daily enable row level security;
revoke all on table private.usage_daily from public, anon, authenticated, service_role;

create table private.last_active (
  user_id uuid primary key references auth.users (id) on delete cascade,
  opened_on date,
  at_uni_on date
);

alter table private.last_active enable row level security;
revoke all on table private.last_active from public, anon, authenticated, service_role;

-- No policies on either table: with row-level security on and no grants, only the database owner
-- (the dashboard) can read them. Everything below that writes them runs as the owner.

-- The day in Germany, so that "today" changes at midnight there, not in UTC.
create function private.berlin_today()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Europe/Berlin')::date;
$$;

revoke execute on function private.berlin_today() from public, anon, authenticated;

-- Adds one to a counter of today's row. `counter` is one of the column names above, never
-- anything a caller chose (only our own functions call this).
create function private.count_today(counter text)
returns void
language plpgsql
set search_path = ''
as $$
begin
  if counter not in ('sign_ups', 'accounts_deleted', 'opened', 'at_uni') then
    raise exception 'Unknown usage counter %', counter;
  end if;
  execute format(
    'insert into private.usage_daily as u (day, %1$I) values ($1, 1)
     on conflict (day) do update set %1$I = u.%1$I + 1',
    counter
  ) using private.berlin_today();
end;
$$;

revoke execute on function private.count_today(text) from public, anon, authenticated;


-- ===========================================================================
-- 2. Counted as it happens
-- ===========================================================================

-- The app calls this when it comes to the front, at most once a day per phone (the phone
-- remembers it only while the app is running). Only the first call of the day counts; the date
-- comes from the server, so a phone's clock can't change it.
create function public.note_app_open()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  today date := private.berlin_today();
begin
  if caller is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;

  insert into private.last_active as l (user_id, opened_on) values (caller, today)
  on conflict (user_id) do update set opened_on = today
    where l.opened_on is distinct from today;
  -- FOUND is false when the row already said today (the update above was skipped).
  if found then
    perform private.count_today('opened');
  end if;
end;
$$;

revoke execute on function public.note_app_open() from public, anon;
grant execute on function public.note_app_open() to authenticated;

-- Runs after every change to a presence row that is "at uni" (arriving, detection refreshing it,
-- a new note). Counts the person once a day. SECURITY DEFINER because whoever changed the row
-- (the person, or an Edge Function for an iPhone automation) may not write private tables.
create function private.count_at_uni_day()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date := private.berlin_today();
begin
  insert into private.last_active as l (user_id, at_uni_on) values (new.user_id, today)
  on conflict (user_id) do update set at_uni_on = today
    where l.at_uni_on is distinct from today;
  if found then
    perform private.count_today('at_uni');
  end if;
  return null;
end;
$$;

revoke execute on function private.count_at_uni_day() from public, anon, authenticated;

create trigger presence_count_at_uni_day
  after update on public.presence
  for each row when (new.status = 'at_uni')
  execute function private.count_at_uni_day();

-- Sign-ups and deleted accounts. A profile is created with every account and deleted with it
-- (also when an account is deleted in the dashboard, which runs as Supabase's auth service:
-- hence SECURITY DEFINER).
create function private.count_account_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.count_today(case when tg_op = 'INSERT' then 'sign_ups' else 'accounts_deleted' end);
  return null;
end;
$$;

revoke execute on function private.count_account_change() from public, anon, authenticated;

create trigger profiles_count_account_change
  after insert or delete on public.profiles
  for each row execute function private.count_account_change();

-- Plans are deleted an hour after their time (#24), so they are counted right before: the
-- clean-up job now calls this instead of deleting them itself. Counted on the plan's own day,
-- with the answers it ended with (someone switching in → out → in counts once). Plans called
-- off by whoever posted them are gone before this and aren't counted.
create function private.delete_expired_plans()
returns void
language plpgsql
set search_path = ''
as $$
begin
  -- Expired plans can't get new answers (answer_plan refuses them), so both statements see the
  -- same plans and answers.
  insert into private.usage_daily as u (day, plans, plans_with_two_in)
  select
    (p.starts_at at time zone 'Europe/Berlin')::date,
    count(*),
    count(*) filter (
      where (select count(*) from public.plan_answers a where a.plan_id = p.id and a.answer = 'in') >= 2
    )
  from public.plans p
  where p.starts_at <= now() - interval '1 hour'
  group by 1
  on conflict (day) do update
    set plans = u.plans + excluded.plans,
        plans_with_two_in = u.plans_with_two_in + excluded.plans_with_two_in;

  delete from public.plans where starts_at <= now() - interval '1 hour';
end;
$$;

revoke execute on function private.delete_expired_plans() from public, anon, authenticated;

-- Same name as the job in the plans migration, so this replaces it (same schedule).
select cron.schedule('delete-expired-plans', '*/15 * * * *', $$select private.delete_expired_plans()$$);


-- ===========================================================================
-- 3. Read every hour
-- ===========================================================================

-- Fills today's totals. Runs at minute 59 of every hour, so the day's last run is at 23:59 in
-- Germany in summer and in winter (pg_cron runs in UTC, which moves against German time); a
-- missed run is made up for by the next one.
create function private.record_usage()
returns void
language plpgsql
set search_path = ''
as $$
declare
  today date := private.berlin_today();
  cohort_day date := today - 28;
  at_uni_now integer;
begin
  -- Fresh "at uni" (the same 12-hour rule as the radar), everybody, whatever their Everyone
  -- switch says: this number is never shown to anyone in the app.
  select count(*) into at_uni_now from public.presence
  where status = 'at_uni' and updated_at > now() - interval '12 hours';

  insert into private.usage_daily as u (
    day, accounts, opened_7d, opened_28d, at_uni_7d, peak_at_uni, week4_cohort, week4_opened
  )
  select
    today,
    (select count(*) from public.profiles),
    (select count(*) from private.last_active where opened_on > today - 7),
    (select count(*) from private.last_active where opened_on > today - 28),
    (select count(*) from private.last_active where at_uni_on > today - 7),
    at_uni_now,
    -- Never fewer than the accounts from that day that still exist: on the day these numbers
    -- started, a row for the day before may exist without having counted its sign-ups.
    case when c.sign_ups is not null then greatest(c.sign_ups, c.still_there) end,
    -- Only meaningful together with the cohort; null when the cohort is unknown.
    case when c.sign_ups is not null then c.still_opening end
  from (
    select
      (select sign_ups from private.usage_daily where day = cohort_day) as sign_ups,
      count(*) as still_there,
      count(*) filter (where l.opened_on > today - 7) as still_opening
    from public.profiles pr
    left join private.last_active l on l.user_id = pr.id
    where (pr.created_at at time zone 'Europe/Berlin')::date = cohort_day
  ) c
  on conflict (day) do update set
    accounts = excluded.accounts,
    opened_7d = excluded.opened_7d,
    opened_28d = excluded.opened_28d,
    at_uni_7d = excluded.at_uni_7d,
    peak_at_uni = greatest(u.peak_at_uni, excluded.peak_at_uni),
    week4_cohort = excluded.week4_cohort,
    week4_opened = excluded.week4_opened;
end;
$$;

revoke execute on function private.record_usage() from public, anon, authenticated;

select cron.schedule('record-usage', '59 * * * *', $$select private.record_usage()$$);


-- ===========================================================================
-- 4. The weekly view (what goes into the pitch)
-- ===========================================================================

-- One row per week (Monday to Sunday). "Weekly active" is the 7-day number of the week's last
-- day with a check, normally Sunday. Retention adds up the daily cohorts of the week, so each
-- person is measured once, on their own 28th day.
create view private.usage_weekly with (security_invoker = true) as
select
  date_trunc('week', day::timestamp)::date as week_of,
  (array_agg(opened_7d order by day desc) filter (where opened_7d is not null))[1] as opened_in_week,
  round(avg(opened), 1) as opened_per_day,
  (array_agg(at_uni_7d order by day desc) filter (where at_uni_7d is not null))[1] as at_uni_in_week,
  round(avg(at_uni), 1) as at_uni_per_day,
  max(peak_at_uni) as peak_at_uni,
  sum(sign_ups) as sign_ups,
  sum(accounts_deleted) as accounts_deleted,
  (array_agg(accounts order by day desc) filter (where accounts is not null))[1] as accounts,
  sum(plans) as plans,
  sum(plans_with_two_in) as plans_with_two_in,
  sum(week4_cohort) as week4_cohort,
  sum(week4_opened) as week4_opened,
  round(100.0 * sum(week4_opened) / nullif(sum(week4_cohort), 0)) as week4_retention_percent
from private.usage_daily
group by 1;

revoke all on table private.usage_weekly from public, anon, authenticated, service_role;
