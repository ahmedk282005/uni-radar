-- The "I'm here" tap counter starts again from 0 every day (owner, Dec 14). Midnight is
-- Europe/Berlin time, the campus's own clock, not UTC (which would flip at 1 or 2 a.m.).
--
-- How: the one row also remembers which Berlin day its total belongs to. The first tap of a new
-- day starts the total over, and until then reading the total answers 0 for a past day. No
-- scheduled job, so nothing to go wrong at midnight. Still no user id and no history: yesterday's
-- number is simply overwritten.

alter table private.im_here_taps
  add column day date not null default ((now() at time zone 'Europe/Berlin')::date);

create or replace function public.add_im_here_taps(taps integer)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  this_minute timestamptz := date_trunc('minute', now());
  today date := (now() at time zone 'Europe/Berlin')::date;
  new_total bigint;
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if taps is null or taps < 1 or taps > 5 then
    raise exception 'taps must be between 1 and 5' using errcode = '22023';
  end if;
  if not (select private.can_send_campus_float()) then
    raise exception 'Only people at uni who are in Everyone can tap "I''m here"' using errcode = '42501';
  end if;

  update private.im_here_taps t
  set total = (case when t.day = today then t.total else 0 end) + taps,
      day = today,
      minute = this_minute,
      minute_taps = (case when t.minute = this_minute then t.minute_taps else 0 end) + taps
  where t.id
    and (t.minute <> this_minute or t.minute_taps + taps <= 3000)
  returning t.total into new_total;

  if new_total is null then
    select (case when t.day = today then t.total else 0 end) into new_total
    from private.im_here_taps t where t.id;
  end if;
  return new_total;
end;
$$;

create or replace function public.im_here_tap_total()
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select t.total from private.im_here_taps t
    where t.id and t.day = (now() at time zone 'Europe/Berlin')::date
      and (select auth.uid()) is not null
  ), 0);
$$;
