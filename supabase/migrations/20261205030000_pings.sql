-- Quick pings (#26): "Coffee?" or a wave to a friend who's at uni, one tap, one notification.
--
-- The app calls the `ping` Edge Function, which checks the login and calls claim_ping below.
-- Rules, all here:
--   - only to someone you share a group with, never to yourself;
--   - only while they're at uni ("at uni" and refreshed in the last 12 hours, like the radar).
--     Someone in ghost mode is "hidden", so they can't be pinged;
--   - at most one ping per friend every 10 minutes, and 10 per person per hour, so nobody can
--     flood anyone;
--   - only phones with notifications on get it (the sender checks the push tokens).
-- A ping is a fixed choice (wave, coffee, Mensa, studying), never free text: the app is not a
-- chat. The message says who sent it, never where anyone is.


-- Who pinged whom when, only for the limits above: rows older than an hour are deleted every
-- 15 minutes, so no history builds up. Not reachable through the Data API.
create table private.pings (
  sender_id uuid not null references auth.users (id) on delete cascade,
  recipient_id uuid not null references auth.users (id) on delete cascade,
  sent_at timestamptz not null default now()
);

create index pings_sender_id_sent_at_idx on private.pings (sender_id, sent_at);
create index pings_recipient_id_idx on private.pings (recipient_id);

alter table private.pings enable row level security;
revoke all on table private.pings from public, anon, authenticated;


-- Edge Functions only. `sender` is the signed-in person the function checked. Returns one row:
-- `result` is ok, not_friends, not_here, too_soon or too_many, and on ok `sender_name` is the
-- name for the message.
create function public.claim_ping(sender uuid, recipient uuid)
returns table (result text, sender_name text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if sender = recipient or not exists (
    select 1
    from public.group_members mine
    join public.group_members theirs on theirs.group_id = mine.group_id
    where mine.user_id = sender and theirs.user_id = recipient
  ) then
    return query select 'not_friends'::text, null::text;
    return;
  end if;

  if not exists (
    select 1 from public.presence p
    where p.user_id = recipient and p.status = 'at_uni' and p.updated_at > now() - interval '12 hours'
  ) then
    return query select 'not_here'::text, null::text;
    return;
  end if;

  if exists (
    select 1 from private.pings g
    where g.sender_id = sender and g.recipient_id = recipient and g.sent_at > now() - interval '10 minutes'
  ) then
    return query select 'too_soon'::text, null::text;
    return;
  end if;

  if (select count(*) from private.pings g where g.sender_id = sender and g.sent_at > now() - interval '1 hour') >= 10 then
    return query select 'too_many'::text, null::text;
    return;
  end if;

  insert into private.pings (sender_id, recipient_id) values (sender, recipient);
  return query select 'ok'::text, (select pr.display_name from public.profiles pr where pr.id = sender);
end;
$$;

revoke execute on function public.claim_ping(uuid, uuid) from public, anon, authenticated;
grant execute on function public.claim_ping(uuid, uuid) to service_role;

select cron.schedule(
  'delete-old-pings',
  '*/15 * * * *',
  $$delete from private.pings where sent_at < now() - interval '1 hour'$$
);
