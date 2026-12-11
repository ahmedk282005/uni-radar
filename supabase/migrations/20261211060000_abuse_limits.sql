-- Security program, Dec 11 (#296): limits on things one account could otherwise do without end,
-- found by trying them against a local copy of the backend.
--
-- 1. profiles.avatar_url: an old idea (a picture of yourself) that the app never used. The app
--    could still write it, with no size limit: 1 MB of text was accepted, and friends' phones
--    would download it with every radar load. The app loses the right to write it, and the
--    column only ever holds nothing or a short https address (it was empty for everyone).
-- 2. Feedback had no limit: one account sent 30 messages of 2,000 characters in a row. Now at
--    most 5 an hour and 20 a day with your name. Anonymous feedback can't be counted per person
--    without remembering who sent it (which would make it not anonymous any more), so it has a
--    shared limit instead: 30 an hour from everyone together.
-- 3. Groups and plans: at most 10 new groups a day and 20 open plans per person. Nobody needs
--    more; without a limit, a script could fill the free database (500 MB) with empty groups.
-- 4. Blocking (#304): only people you know, so a block can't be used to look up a stranger's name.
-- Limits answer with errcode UR429, like the wrong-invite-code limit.


-- 1. avatar_url --------------------------------------------------------------------------------

revoke update (avatar_url) on table public.profiles from authenticated;

alter table public.profiles
  add constraint profiles_avatar_url_check
  check (avatar_url is null or (char_length(avatar_url) <= 500 and avatar_url ~ '^https://'));


-- 2. Feedback ----------------------------------------------------------------------------------

-- Counting named feedback uses the feedback rows themselves (user_id + created_at), anonymous
-- feedback counts rows without a user_id: no new table, nothing new remembered about anyone.
create index if not exists feedback_user_id_created_at_idx on public.feedback (user_id, created_at);

create or replace function public.send_feedback(message text, anonymous boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
begin
  if caller is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;

  if anonymous then
    if (
      select count(*) from public.feedback f
      where f.user_id is null and f.created_at > now() - interval '1 hour'
    ) >= 30 then
      raise exception 'A lot of anonymous feedback arrived this hour. Please try again later.'
        using errcode = 'UR429';
    end if;
  elsif (
    select count(*) from public.feedback f
    where f.user_id = caller and f.created_at > now() - interval '1 hour'
  ) >= 5 or (
    select count(*) from public.feedback f
    where f.user_id = caller and f.created_at > now() - interval '1 day'
  ) >= 20 then
    raise exception 'You sent a lot of feedback already. Please try again later.' using errcode = 'UR429';
  end if;

  insert into public.feedback (user_id, message)
  values (case when anonymous then null else caller end, btrim(message));
end;
$$;

revoke execute on function public.send_feedback(text, boolean) from public, anon;
grant execute on function public.send_feedback(text, boolean) to authenticated;


-- 3. Groups and plans --------------------------------------------------------------------------

create index if not exists groups_created_by_created_at_idx on public.groups (created_by, created_at);

create or replace function public.create_group(group_name text)
returns public.groups
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  new_group public.groups;
begin
  if caller is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;

  if (
    select count(*) from public.groups g
    where g.created_by = caller and g.created_at > now() - interval '1 day'
  ) >= 10 then
    raise exception 'You created 10 groups today. Please try again tomorrow.' using errcode = 'UR429';
  end if;

  -- A clash with an existing code is very unlikely, but possible: just try a new one.
  loop
    begin
      insert into public.groups (name, invite_code, created_by)
      values (trim(group_name), private.generate_invite_code(), caller)
      returning * into new_group;
      exit;
    exception when unique_violation then
      -- loop again with a fresh code
    end;
  end loop;

  insert into public.group_members (group_id, user_id)
  values (new_group.id, caller);

  return new_group;
end;
$$;

revoke execute on function public.create_group(text) from public, anon;
grant execute on function public.create_group(text) to authenticated;

create or replace function public.create_plan(target_group_id bigint, plan_title text, plan_starts_at timestamptz)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  new_id bigint;
begin
  if caller is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.group_members where group_id = target_group_id and user_id = caller
  ) then
    raise exception 'You are not in this group.' using errcode = '42501';
  end if;
  if plan_starts_at < now() - interval '15 minutes' or plan_starts_at > now() + interval '18 hours' then
    raise exception 'A plan must be for today.' using errcode = '22023';
  end if;
  -- Plans are deleted an hour after their time, so this counts the ones still open.
  if (select count(*) from public.plans p where p.created_by = caller) >= 20 then
    raise exception 'You have 20 plans open already.' using errcode = 'UR429';
  end if;

  insert into public.plans (group_id, created_by, title, starts_at)
  values (target_group_id, caller, trim(plan_title), plan_starts_at)
  returning id into new_id;

  insert into public.plan_answers (plan_id, user_id, answer) values (new_id, caller, 'in');
  return new_id;
end;
$$;

revoke execute on function public.create_plan(bigint, text, timestamptz) from public, anon;
grant execute on function public.create_plan(bigint, text, timestamptz) to authenticated;


-- 4. Blocking only people you know (#304) ----------------------------------------------------
-- block_person accepted any account id, and the "Blocked people" list (and Download my data)
-- then showed that person's name: anyone with an account id could look up the name behind it.
-- Now the same rule as report_person: someone you see (shared group or friend), anyone you have a
-- friend request with, or someone you already blocked. Everything else gets the same answer as
-- an id that doesn't exist, so it doesn't tell whether the account exists either.

create or replace function public.block_person(person uuid)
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
  if person is null or person = caller or not exists (select 1 from public.profiles pr where pr.id = person) or not (
    private.can_see_each_other(caller, person)
    or exists (
      select 1 from private.friendships f
      where f.user_a = least(caller, person) and f.user_b = greatest(caller, person)
    )
    or exists (select 1 from private.blocks k where k.blocker_id = caller and k.blocked_id = person)
  ) then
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

revoke execute on function public.block_person(uuid) from public, anon;
grant execute on function public.block_person(uuid) to authenticated;
