-- The campus number (#100): "37 Uni Radar users at TUHH", one number for the whole campus,
-- the same for everyone who is signed in, whether or not they know anyone there.
--
-- Rules, all here:
--   - counts people whose status is "at uni" and fresh (refreshed in the last 12 hours, like the
--     radar). Ghost mode is the status "hidden", so it is never counted;
--   - everyone at uni is counted unless they turned off "Count me in the campus number" in
--     Settings (profiles.counted_on_campus, on by default: the owner's pick, so the number means
--     something from day one);
--   - rounded in here: 0 → none, 1–4 → few, 5 or more → the number. The exact small number never
--     leaves the database, so nobody can single out the one person who's there at 7 am;
--   - worked out live from presence, nothing stored: no history, no "busier than usual";
--   - nobody is ever named.


-- ===========================================================================
-- 1. The switch
-- ===========================================================================

alter table public.profiles
  add column counted_on_campus boolean not null default true;

-- Only you can change yours (the existing "update their own profile" policy). People in your
-- groups can read it like the rest of your profile; it says nothing about where you are.
grant update (counted_on_campus) on table public.profiles to authenticated;


-- ===========================================================================
-- 2. The number
-- ===========================================================================

-- One row, always: `bucket` is none, few or number, and `people` is only filled in for number.
-- SECURITY DEFINER because RLS only lets you read the presence of people in your groups; this
-- function reads everyone's but only ever hands out the rounded total.
create function public.campus_count()
returns table (bucket text, people integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  here integer;
begin
  if (select auth.uid()) is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;

  select count(*)::integer into here
  from public.presence p
  join public.profiles pr on pr.id = p.user_id
  where p.status = 'at_uni'
    and p.updated_at > now() - interval '12 hours'
    and pr.counted_on_campus;

  if here = 0 then
    return query select 'none'::text, null::integer;
  elsif here < 5 then
    return query select 'few'::text, null::integer;
  else
    return query select 'number'::text, here;
  end if;
end;
$$;

revoke execute on function public.campus_count() from public, anon;
grant execute on function public.campus_count() to authenticated;
