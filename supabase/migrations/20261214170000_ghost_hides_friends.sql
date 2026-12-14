-- Ghost mode works both ways (owner, Dec 14): while you are hidden, you don't see who of your
-- friends and group members is at uni either. The Everyone view stays (numbers and anonymous
-- avatars come from functions that never needed this policy).
--
-- It is enforced here, in the presence read policy, so a modified app can't get around it.
-- Names and the member lists (profiles) stay readable: only the "who is where" part is closed.

-- Whether the signed-in user is in ghost mode. SECURITY DEFINER because the presence policy
-- below can't read presence itself (that would call the policy again, endlessly).
create function private.am_hidden()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.presence p
    where p.user_id = (select auth.uid()) and p.status = 'hidden'
  );
$$;

revoke execute on function private.am_hidden() from public, anon;
grant execute on function private.am_hidden() to authenticated;

drop policy "Users can read presence of their groups and friends" on public.presence;
create policy "Users can read presence of their groups and friends"
  on public.presence for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (
      user_id in (select private.my_people_ids())
      and not (select private.am_hidden())
    )
  );

-- "Early bird" names one of your people: not while you are hidden.
create or replace function public.early_bird_today()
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

  if bird is not null
     and (bird = caller or (bird in (select private.my_people_ids()) and not private.am_hidden())) then
    return query select bird;
  end if;
end;
$$;

revoke execute on function public.early_bird_today() from public, anon;
grant execute on function public.early_bird_today() to authenticated;

-- Everyone: while you are hidden, your friends and group members show up there as anonymous
-- avatars like everybody else (owner, Dec 14: anything else would be unfair, you could still
-- recognise them while they can't see you). Not hidden: unchanged, people you can see come
-- with their names from the usual radar query.
create or replace function public.everyone_at_uni()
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
      and (private.am_hidden() or p.user_id not in (select private.my_people_ids()))
    order by a.avatar collate "C";
end;
$$;

revoke execute on function public.everyone_at_uni() from public, anon;
grant execute on function public.everyone_at_uni() to authenticated;
