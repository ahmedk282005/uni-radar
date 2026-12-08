-- Usual uni days (#120): the weekdays someone is usually at uni, picked by hand in Settings and
-- shown on group pages ("Usually Tue, Thu"), so friends can plan ahead.
--
-- Privacy: typed by the person, never worked out from detection, so it is not a location
-- history (CLAUDE.md rule 2). It is part of the profile, so exactly the people who can already
-- read your profile (your groups and friends, see the friends migration) can read it. Ghost
-- mode doesn't hide it: it says nothing about where anyone is right now.

-- 1 = Monday … 5 = Friday (the Mensa and lectures are weekdays only), sorted, each once.
-- Empty = not set, the default for everyone.
alter table public.profiles
  add column usual_days smallint[] not null default '{}'
  constraint profiles_usual_days_weekdays
    check (usual_days <@ array[1, 2, 3, 4, 5]::smallint[] and cardinality(usual_days) <= 5);

-- Reading needs nothing new: the table-level SELECT grant and the policy "Users can read profiles
-- of their groups and friends" cover the new column. There is deliberately no column UPDATE
-- grant: the app writes it only through set_usual_days(), which sorts and de-duplicates, so the
-- stored list is always in one shape.


-- ===========================================================================
-- set_usual_days(days): replace your own usual days, returns what was stored
--
-- SECURITY DEFINER because the app has no UPDATE grant on the column. That's why it checks that
-- the caller is signed in and only ever writes auth.uid()'s row.
-- ===========================================================================

create function public.set_usual_days(days smallint[])
returns smallint[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  cleaned smallint[];
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if exists (select 1 from unnest(coalesce(days, '{}')) as d where d is null or d not between 1 and 5) then
    raise exception 'Usual days must be weekdays, 1 (Monday) to 5 (Friday)' using errcode = '22023';
  end if;

  select coalesce(array_agg(distinct d order by d), '{}')
    into cleaned
    from unnest(coalesce(days, '{}')) as d;

  update public.profiles set usual_days = cleaned where id = me;
  return cleaned;
end;
$$;

revoke execute on function public.set_usual_days(smallint[]) from public, anon;
grant execute on function public.set_usual_days(smallint[]) to authenticated;
