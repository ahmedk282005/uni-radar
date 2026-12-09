-- Everyone on campus (#122, milestone 7): the radar's "Everyone" shows every Campus Radar user who is
-- at uni at TUHH. People you already see (your groups, your friends) appear as themselves, through
-- the existing read policies. Everyone else appears only as an avatar: an emoji, never a name.
-- Also the numbers for the campus map (#125): how many people are in each building.
--
-- Rules (owner's decisions, Dec 8–9, docs/DECISIONS.md):
--   - Who is in Everyone: "at uni", refreshed in the last 12 hours, and the switch
--     profiles.counted_on_campus on (#100's "Count me on campus", shown as "Show me in Everyone"
--     from now on; on by default). Ghost mode is the status "hidden", so it's never in.
--   - Strangers (CLAUDE.md privacy rule 6) only ever get numbers and avatars: never a name, user
--     id, arrival time, note or building. everyone_at_uni() returns one column, the avatar.
--   - Sorted by avatar, not by arrival: the order of arrival would tell who just came.
--   - Everyone gets a random avatar at sign-up and may change it, but only to one from the fixed
--     list below (no free text, so nothing rude or identifying can be typed in). Nobody can read
--     whose avatar is whose: the table lives in `private`, and people who know you see your name.
--   - Exact numbers, also below 5 (the owner's pick after being told a small number can give
--     someone away).
--   - Campus map (#125): one count per building, and people with no building (the web, unclear
--     readings, "Show my building" off) as "somewhere on campus". Only the building ids the app
--     knows (src/constants/campus-buildings.ts) are passed on; anything else typed into
--     presence.building counts as "somewhere on campus", so nobody can send text to strangers.
--   - Worked out live from presence, nothing stored: no history.
--
-- Error codes the app can turn into its own words:
--   42501  not signed in
--   22023  not one of the avatars in the list


-- ===========================================================================
-- 1. Avatars
-- ===========================================================================

-- The avatars anyone can have, in picker order. The app has the same list
-- (src/features/everyone/avatars.ts, checked by a unit test). Animals only: no faces, flags or
-- skin tones that could say something about a person, and nothing that reads as an insult when
-- it's handed out at random.
create function private.everyone_avatar_choices()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array[
    '🦊', '🐼', '🐸', '🐙', '🦉', '🐢', '🦔', '🐝', '🦋', '🐧', '🐨', '🦁',
    '🐯', '🐰', '🐻', '🦄', '🐳', '🐬', '🦀', '🐞', '🦒', '🦘', '🦦', '🦩',
    '🦜', '🐘', '🦓', '🐹', '🐱', '🐶', '🦝', '🐠', '🐺', '🦈', '🐲', '🦚'
  ];
$$;

-- One of them at random: everyone's first avatar.
create function private.random_everyone_avatar()
returns text
language sql
volatile
set search_path = ''
as $$
  select choices[1 + floor(random() * cardinality(choices))::integer]
  from (select private.everyone_avatar_choices() as choices) as list;
$$;

-- One avatar per person. Named `everyone_avatars` so it's never confused with the old
-- profiles.avatar_url idea (a picture of yourself).
create table private.everyone_avatars (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  avatar text not null default private.random_everyone_avatar()
    check (avatar = any (private.everyone_avatar_choices())),
  updated_at timestamptz not null default now()
);

-- Not reachable through the Data API (private schema); RLS without policies as a second lock.
-- The app reads and writes it only through the functions below.
alter table private.everyone_avatars enable row level security;
revoke all on table private.everyone_avatars from public, anon, authenticated;

-- Only for the table's default and the functions below.
revoke execute on function private.everyone_avatar_choices() from public, anon, authenticated;
revoke execute on function private.random_everyone_avatar() from public, anon, authenticated;

-- Everyone who signs up from now on gets a random avatar together with their profile.
-- SECURITY DEFINER because sign-up runs as Supabase's auth service (see handle_new_user).
create function private.give_everyone_avatar()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into private.everyone_avatars (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$;

create trigger profiles_give_everyone_avatar
  after insert on public.profiles
  for each row execute function private.give_everyone_avatar();

revoke execute on function private.give_everyone_avatar() from public, anon, authenticated;

-- Everyone who already has an account gets one now, each picked separately.
insert into private.everyone_avatars (user_id)
select id from public.profiles
on conflict (user_id) do nothing;


-- ===========================================================================
-- 2. Your own avatar (Settings → "Your avatar")
--
-- SECURITY DEFINER so they can reach the private table. Each checks that the caller is signed
-- in and only ever acts for auth.uid().
-- ===========================================================================

-- Your avatar. Makes one if you somehow have none, so the answer is never empty.
create function public.my_everyone_avatar()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  result text;
begin
  if caller is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;

  insert into private.everyone_avatars (user_id) values (caller) on conflict (user_id) do nothing;
  select a.avatar into result from private.everyone_avatars a where a.user_id = caller;
  return result;
end;
$$;

-- Changes your avatar to one from the list, and returns it.
create function public.set_my_everyone_avatar(new_avatar text)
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
  if new_avatar is null or not (new_avatar = any (private.everyone_avatar_choices())) then
    raise exception 'Pick one of the avatars in the list.' using errcode = '22023';
  end if;

  insert into private.everyone_avatars (user_id, avatar) values (caller, new_avatar)
  on conflict (user_id) do update set avatar = excluded.avatar, updated_at = now();
  return new_avatar;
end;
$$;

revoke execute on function public.my_everyone_avatar() from public, anon;
revoke execute on function public.set_my_everyone_avatar(text) from public, anon;
grant execute on function public.my_everyone_avatar() to authenticated;
grant execute on function public.set_my_everyone_avatar(text) to authenticated;


-- ===========================================================================
-- 3. Everyone at uni whom you don't know (the radar's "Everyone")
-- ===========================================================================

-- One row per person in Everyone who is at uni right now and whom you can't already see (not
-- you, not in your groups, not your friend), with nothing but their avatar. People you can see
-- come from the radar's usual query, with their name. Sorted by avatar, so the order says nothing
-- about who came when. SECURITY DEFINER because RLS only lets you read the presence of people
-- you may see.
create function public.everyone_at_uni()
returns table (avatar text)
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
    select a.avatar
    from public.presence p
    join public.profiles pr on pr.id = p.user_id
    join private.everyone_avatars a on a.user_id = p.user_id
    where p.status = 'at_uni'
      and p.updated_at > now() - interval '12 hours'
      and pr.counted_on_campus
      and p.user_id <> (select auth.uid())
      and p.user_id not in (select private.my_people_ids())
    order by a.avatar collate "C";
end;
$$;

revoke execute on function public.everyone_at_uni() from public, anon;
grant execute on function public.everyone_at_uni() to authenticated;


-- ===========================================================================
-- 4. How many people are in each building (the campus map, #125)
-- ===========================================================================

-- One row per building with someone in it, plus one row with building NULL for everyone in
-- Everyone without a known building ("somewhere on campus"). The rows add up to campus_count().
-- Only numbers: no ids, names or times. A NULL building inside a row is fine; the rule about NULL
-- results (.claude/rules/supabase.md) is about a function returning NULL itself.
create function public.campus_counts()
returns table (building text, people integer)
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
    select counted.known_building, count(*)::integer
    from (
      select case
          -- The ids in src/constants/campus-buildings.ts (checked by a unit test).
          when p.building = any (array[
            'A', 'B', 'C/D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q'
          ]) then p.building
        end as known_building
      from public.presence p
      join public.profiles pr on pr.id = p.user_id
      where p.status = 'at_uni'
        and p.updated_at > now() - interval '12 hours'
        and pr.counted_on_campus
    ) as counted
    group by counted.known_building
    order by counted.known_building collate "C" nulls last;
end;
$$;

revoke execute on function public.campus_counts() from public, anon;
grant execute on function public.campus_counts() to authenticated;
