-- "Add friend" from a group's member list (owner, Dec 11): tap someone in a group you share and
-- send them a friend request, without needing their friend code.
--
-- Same rules as send_friend_request(code) (20261210100000_reports_and_blocks.sql): mutual, they
-- decide, a block makes it look sent but stores nothing, a request they sent you first turns
-- into a friendship, 20 waiting requests at most. The one difference is how the other person is
-- found: by id, and only if you share a group with them. Without that check this would be a way
-- to ask the server "does this id exist?" and to send requests to strangers; a group member's id
-- is already something the app shows you (it is how the member list is built), so nothing new is
-- revealed. Anyone else gets an error, the same one for "no such person" and "not in your group".
--
-- The existing send_friend_request(code) is left as it is on purpose: it is live and tested, and
-- the little duplication here is cheaper than touching it.

create function public.send_friend_request_to_member(person uuid)
returns table (person_id uuid, display_name text, status text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  pair_a uuid;
  pair_b uuid;
  existing private.friendships;
  result text;
begin
  if caller is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;

  if person is null or person = caller then
    raise exception 'This is your own friend code.' using errcode = 'UR422';
  end if;

  if not (person in (select private.my_group_member_ids())) then
    raise exception 'You can only add people you share a group with.' using errcode = 'UR423';
  end if;

  if private.is_blocked_between(caller, person) then
    return query
      select pr.id, pr.display_name, 'pending'::text
      from public.profiles pr
      where pr.id = person;
    return;
  end if;

  pair_a := least(caller, person);
  pair_b := greatest(caller, person);

  -- A request nobody accepted within 14 days is over, even before the nightly clean-up.
  delete from private.friendships f
  where f.user_a = pair_a and f.user_b = pair_b
    and f.status <> 'accepted' and f.created_at <= now() - interval '14 days';

  select * into existing
  from private.friendships f
  where f.user_a = pair_a and f.user_b = pair_b
  for update;

  if not found then
    -- Declined requests count too, so the limit never gives a "Not now" away.
    if (
      select count(*) from private.friendships f
      where f.requested_by = caller and f.status <> 'accepted'
        and f.created_at > now() - interval '14 days'
    ) >= 20 then
      raise exception 'You have 20 friend requests waiting for an answer.' using errcode = 'UR420';
    end if;

    insert into private.friendships (user_a, user_b, requested_by)
    values (pair_a, pair_b, caller)
    on conflict do nothing;
    result := 'pending';
  elsif existing.status = 'accepted' then
    result := 'accepted';
  elsif existing.requested_by = caller then
    -- Asked before: nothing changes. A "Not now" stays hidden and its 14 days keep running.
    result := 'pending';
  else
    -- They had already asked you (even if you said "Not now" back then): you both want it now.
    update private.friendships f
    set status = 'accepted', answered_at = now()
    where f.user_a = pair_a and f.user_b = pair_b;
    result := 'accepted';
  end if;

  return query
    select pr.id, pr.display_name, result
    from public.profiles pr
    where pr.id = person;
end;
$$;

revoke execute on function public.send_friend_request_to_member(uuid) from public, anon;
grant execute on function public.send_friend_request_to_member(uuid) to authenticated;
