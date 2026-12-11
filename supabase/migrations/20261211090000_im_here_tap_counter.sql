-- A live counter of how often everyone has tapped "I'm here" (owner, Dec 11: "could be fun for
-- people to see"). One number for the whole app, shown next to the button on the radar.
--
-- Privacy: the floats themselves stay as they were (Realtime Broadcast, nothing stored). This
-- keeps only the running total: no user id, no time per tap, nothing about who tapped. So it
-- isn't in "Download my data": there is nothing of yours in it.
--
-- Limits (like #296): only someone who may send floats (at uni within 12 h, not ghost, "Show me
-- in Everyone" on; the same helper as the Realtime policy) can add, at most 5 taps per call (what
-- a phone bundles in 400 ms). A per-person limit would mean remembering who tapped, so, like
-- anonymous feedback, there is a shared one instead: at most 3,000 taps a minute from everyone
-- together. Taps beyond it still float; they just don't count until the next minute.

create table private.im_here_taps (
  -- Exactly one row.
  id boolean primary key default true check (id),
  total bigint not null default 0 check (total >= 0),
  -- The current minute and how many taps it has counted, for the shared limit.
  minute timestamptz not null default date_trunc('minute', now()),
  minute_taps integer not null default 0 check (minute_taps between 0 and 3000)
);

alter table private.im_here_taps enable row level security;
revoke all on table private.im_here_taps from public, anon, authenticated;

insert into private.im_here_taps default values;

-- Adds your taps and answers the new total. Errors: not signed in or not allowed to send (42501),
-- a tap count outside 1-5 (22023). Over the shared limit it adds nothing and answers the total.
create function public.add_im_here_taps(taps integer)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  this_minute timestamptz := date_trunc('minute', now());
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
  set total = t.total + taps,
      minute = this_minute,
      minute_taps = (case when t.minute = this_minute then t.minute_taps else 0 end) + taps
  where t.id
    and (t.minute <> this_minute or t.minute_taps + taps <= 3000)
  returning t.total into new_total;

  if new_total is null then
    select t.total into new_total from private.im_here_taps t where t.id;
  end if;
  return new_total;
end;
$$;

revoke execute on function public.add_im_here_taps(integer) from public, anon;
grant execute on function public.add_im_here_taps(integer) to authenticated;

-- The total, for anyone signed in (like the floats themselves).
create function public.im_here_tap_total()
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select t.total from private.im_here_taps t where t.id and (select auth.uid()) is not null), 0);
$$;

revoke execute on function public.im_here_tap_total() from public, anon;
grant execute on function public.im_here_tap_total() to authenticated;
