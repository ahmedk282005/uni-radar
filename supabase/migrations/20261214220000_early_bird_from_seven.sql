-- Early bird (#284) only counts arrivals from 07:00 (owner, Dec 14). Before that, a status
-- "at uni" is more likely a night in the library, someone living next to campus or a detection
-- slip than a real early start, and it made the crown easy to win by accident. Someone already
-- at uni before 07:00 is never today's early bird; the earliest arrival from 07:00 is.
-- Otherwise the same as …_ghost_hides_friends.sql (crown until noon, only for the early bird and
-- the people who can already see them, not while you're hidden).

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
    and (s.status_since at time zone 'Europe/Berlin')::time >= time '07:00'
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
