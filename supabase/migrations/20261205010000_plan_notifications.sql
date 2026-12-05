-- Plan notifications (#24): "Jonas asked: Mensa at 12:30" to everyone else in the plan's group.
--
-- Right after posting a plan, the app asks the plan-notify Edge Function to tell the group. The
-- function checks the login and calls claim_plan_notification below, which holds every rule
-- about whether a plan may notify anyone, and whom:
--   - only whoever posted the plan can ask, and only within 10 minutes of posting it;
--   - a plan notifies once, however often the app asks;
--   - at most 5 notifying plans per person per hour, so nobody can flood a group;
--   - it goes to the plan's group, minus whoever posted it. Only phones that turned
--     notifications on have push tokens (private.push_tokens), so the opt-in is kept by the
--     sender. Ghost mode doesn't matter here: a plan says nothing about where anyone is.
-- No location here: the message holds names, the plan's title and its time.


-- Which plans have notified their group. Deleted with the plan (an hour after its time), so it
-- keeps nothing a plan doesn't already show. Plans posted with a time up to 15 minutes in the
-- past disappear a little sooner, which only makes the hourly limit below a bit gentler.
create table private.plan_notifications (
  plan_id bigint primary key references public.plans (id) on delete cascade,
  sent_at timestamptz not null default now()
);

-- Not reachable through the Data API (private schema); RLS without policies as a second lock.
alter table private.plan_notifications enable row level security;
revoke all on table private.plan_notifications from public, anon, authenticated;


-- Edge Functions only. `caller` is the signed-in person the function checked; returns one row
-- (who to notify and what about) or no row when this plan may not notify anyone.
create function public.claim_plan_notification(target_plan_id bigint, caller uuid)
returns table (
  recipient_ids uuid[],
  poster_name text,
  group_name text,
  plan_title text,
  plan_starts_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  the_plan public.plans%rowtype;
  recent integer;
begin
  select p.* into the_plan from public.plans p where p.id = target_plan_id;
  if not found or the_plan.created_by <> caller or the_plan.created_at < now() - interval '10 minutes' then
    return;
  end if;

  select count(*) into recent
  from private.plan_notifications n
  join public.plans p on p.id = n.plan_id
  where p.created_by = caller and n.sent_at > now() - interval '1 hour';
  if recent >= 5 then
    return;
  end if;

  -- Claimed by the first call only; a repeated call finds the row and notifies nobody.
  insert into private.plan_notifications (plan_id) values (the_plan.id) on conflict do nothing;
  if not found then
    return;
  end if;

  return query
  select
    array(
      select m.user_id from public.group_members m
      where m.group_id = the_plan.group_id and m.user_id <> caller
    ),
    (select pr.display_name from public.profiles pr where pr.id = caller),
    (select g.name from public.groups g where g.id = the_plan.group_id),
    the_plan.title,
    the_plan.starts_at;
end;
$$;

revoke execute on function public.claim_plan_notification(bigint, uuid) from public, anon, authenticated;
grant execute on function public.claim_plan_notification(bigint, uuid) to service_role;
