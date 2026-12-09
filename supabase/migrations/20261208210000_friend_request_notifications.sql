-- Friend request notifications (#99): "Jonas wants to be friends on Campus Radar" to whoever got
-- the request. Tapping it opens the Groups tab, where the request waits with Accept / Not now;
-- the notification itself has no buttons, so sharing your status is never one accidental tap on
-- the lock screen.
--
-- Right after send_friend_request answers 'pending', the app asks the friend-request-notify Edge
-- Function to tell the other person. The function checks the login and calls
-- claim_friend_request_notification below, which holds every rule (the pattern of
-- claim_plan_notification, #24):
--   - only whoever sent the request can ask, only while it waits for an answer, and only within
--     10 minutes of sending it;
--   - one notification per sender and person in 14 days, the time a request lasts. Asking again
--     changes nothing anyway (#96), and taking a request back and sending a new one doesn't ring
--     their phone again either;
--   - at most 10 an hour per sender (sending requests needs codes, so this is only a backstop);
--   - only phones that turned notifications on have push tokens (private.push_tokens), so the
--     opt-in is kept by the sender. Ghost mode doesn't matter: a request says nothing about where
--     anyone is.
-- No location here, and nothing about the person who gets the request goes back to the sender:
-- the function answers the same whether a notification went out or not.


-- Who was notified about a request from whom, and when. Only for the rules above: rows older than
-- 14 days are deleted every night, so no list of who asked whom builds up.
create table private.friend_request_notifications (
  sender_id uuid not null references public.profiles (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  sent_at timestamptz not null default now(),
  primary key (sender_id, recipient_id)
);

-- Not reachable through the Data API (private schema); RLS without policies as a second lock.
alter table private.friend_request_notifications enable row level security;
revoke all on table private.friend_request_notifications from public, anon, authenticated;


-- Edge Functions only. `sender` is the signed-in person the function checked; returns one row
-- (the sender's name, for the message) or no row when this request may not notify anyone.
create function public.claim_friend_request_notification(sender uuid, recipient uuid)
returns table (sender_name text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- A request the sender made in the last 10 minutes that still waits for an answer. A "Not now"
  -- (declined) never notifies.
  if not exists (
    select 1 from private.friendships f
    where f.user_a = least(sender, recipient) and f.user_b = greatest(sender, recipient)
      and f.requested_by = sender
      and f.status = 'pending'
      and f.created_at > now() - interval '10 minutes'
  ) then
    return;
  end if;

  if (
    select count(*) from private.friend_request_notifications n
    where n.sender_id = sender and n.sent_at > now() - interval '1 hour'
  ) >= 10 then
    return;
  end if;

  -- Claimed by the first call only: a repeated call, or a new request to the same person within
  -- 14 days, finds a recent row and notifies nobody. An older row is taken over.
  insert into private.friend_request_notifications as n (sender_id, recipient_id)
  values (sender, recipient)
  on conflict (sender_id, recipient_id) do update set sent_at = now()
  where n.sent_at <= now() - interval '14 days';
  if not found then
    return;
  end if;

  return query select pr.display_name from public.profiles pr where pr.id = sender;
end;
$$;

revoke execute on function public.claim_friend_request_notification(uuid, uuid) from public, anon, authenticated;
grant execute on function public.claim_friend_request_notification(uuid, uuid) to service_role;

-- Rows older than 14 days only kept the limit above; delete them every night (03:35 UTC, just
-- after the expired requests themselves).
select cron.schedule(
  'delete-old-friend-request-notifications',
  '35 3 * * *',
  $$delete from private.friend_request_notifications where sent_at <= now() - interval '14 days'$$
);
