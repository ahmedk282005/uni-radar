-- Plans: "Mensa at 12:00", posted to one group; members answer "I'm in" or "Not today".
--
-- Privacy:
--   - a plan belongs to exactly one group, and only that group's members can read it and its
--     answers: nobody sees the names of people they don't share a group with;
--   - a plan disappears one hour after its time. Policies hide it from then on, and a job
--     every 15 minutes deletes it with its answers, so no archive builds up;
--   - plans hold no location data beyond the words people type.
--
-- The app can't write the tables directly: the three functions at the bottom check membership
-- and the rules, the same pattern as groups (see the groups migration).


create table public.plans (
  id bigint generated always as identity primary key,
  group_id bigint not null references public.groups (id) on delete cascade,
  created_by uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 40),
  starts_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index plans_group_id_idx on public.plans (group_id);
create index plans_starts_at_idx on public.plans (starts_at);

create table public.plan_answers (
  plan_id bigint not null references public.plans (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  answer text not null check (answer in ('in', 'out')),
  answered_at timestamptz not null default now(),
  primary key (plan_id, user_id)
);

create index plan_answers_user_id_idx on public.plan_answers (user_id);

alter table public.plans enable row level security;
alter table public.plan_answers enable row level security;

revoke all on table public.plans from anon, authenticated;
revoke all on table public.plan_answers from anon, authenticated;
grant select on table public.plans to authenticated;
grant select on table public.plan_answers to authenticated;
grant select, insert, update, delete on table public.plans to service_role;
grant select, insert, update, delete on table public.plan_answers to service_role;


-- ===========================================================================
-- Reading
-- ===========================================================================

-- Ids of the caller's groups' plans that haven't expired. SECURITY DEFINER (like the helpers
-- in the groups migration) so the answers policy doesn't depend on the plans policy.
create function private.my_visible_plan_ids()
returns setof bigint
language sql
stable
security definer
set search_path = ''
as $$
  select id
  from public.plans
  where group_id in (select private.my_group_ids())
    and starts_at > now() - interval '1 hour';
$$;

revoke execute on function private.my_visible_plan_ids() from public, anon;
grant execute on function private.my_visible_plan_ids() to authenticated;

create policy "Members can read current plans of their groups"
  on public.plans for select
  to authenticated
  using (id in (select private.my_visible_plan_ids()));

create policy "Members can read answers to their groups' current plans"
  on public.plan_answers for select
  to authenticated
  using (plan_id in (select private.my_visible_plan_ids()));


-- ===========================================================================
-- Writing
-- ===========================================================================

-- Posts a plan to one of the caller's groups; the caller is "in" straight away.
-- starts_at may be up to 15 minutes in the past ("now", with a slow phone clock) and at most
-- 18 hours ahead: plans are for today, not a calendar.
create function public.create_plan(target_group_id bigint, plan_title text, plan_starts_at timestamptz)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  new_id bigint;
begin
  if caller is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.group_members where group_id = target_group_id and user_id = caller
  ) then
    raise exception 'You are not in this group.' using errcode = '42501';
  end if;
  if plan_starts_at < now() - interval '15 minutes' or plan_starts_at > now() + interval '18 hours' then
    raise exception 'A plan must be for today.' using errcode = '22023';
  end if;

  insert into public.plans (group_id, created_by, title, starts_at)
  values (target_group_id, caller, trim(plan_title), plan_starts_at)
  returning id into new_id;

  insert into public.plan_answers (plan_id, user_id, answer) values (new_id, caller, 'in');
  return new_id;
end;
$$;

-- "in" or "out" for a current plan of one of the caller's groups; answering again changes it.
create function public.answer_plan(target_plan_id bigint, plan_answer text)
returns void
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
  if plan_answer not in ('in', 'out') then
    raise exception 'The answer must be in or out.' using errcode = '22023';
  end if;
  if not exists (
    select 1
    from public.plans p
    join public.group_members m on m.group_id = p.group_id and m.user_id = caller
    where p.id = target_plan_id and p.starts_at > now() - interval '1 hour'
  ) then
    raise exception 'This plan is over or not in your groups.' using errcode = '42501';
  end if;

  insert into public.plan_answers (plan_id, user_id, answer)
  values (target_plan_id, caller, plan_answer)
  on conflict (plan_id, user_id) do update set answer = excluded.answer, answered_at = now();
end;
$$;

-- Only whoever posted a plan can call it off.
create function public.delete_plan(target_plan_id bigint)
returns void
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
  delete from public.plans where id = target_plan_id and created_by = caller;
  if not found then
    raise exception 'Only whoever posted a plan can delete it.' using errcode = '42501';
  end if;
end;
$$;

revoke execute on function public.create_plan(bigint, text, timestamptz) from public, anon;
revoke execute on function public.answer_plan(bigint, text) from public, anon;
revoke execute on function public.delete_plan(bigint) from public, anon;
grant execute on function public.create_plan(bigint, text, timestamptz) to authenticated;
grant execute on function public.answer_plan(bigint, text) to authenticated;
grant execute on function public.delete_plan(bigint) to authenticated;


-- ===========================================================================
-- Live updates and clean-up
-- ===========================================================================

-- New plans and answers reach friends' phones at once. The app listens to INSERT and UPDATE
-- only (Postgres can't apply RLS to DELETE events), as for presence.
alter publication supabase_realtime add table public.plans, public.plan_answers;

-- Deletes expired plans (and, by cascade, their answers) every 15 minutes.
create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;

select cron.schedule(
  'delete-expired-plans',
  '*/15 * * * *',
  $$delete from public.plans where starts_at <= now() - interval '1 hour'$$
);
