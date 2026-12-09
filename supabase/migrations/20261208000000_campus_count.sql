-- The campus number (#100): "37 Campus Radar users at TUHH", one number for the whole campus,
-- the same for everyone who is signed in, whether or not they know anyone there.
--
-- Rules, all here:
--   - counts people whose status is "at uni" and fresh (refreshed in the last 12 hours, like the
--     radar). Ghost mode is the status "hidden", so it is never counted;
--   - everyone at uni is counted unless they turned off "Count me on campus" in Settings
--     (profiles.counted_on_campus, on by default: the owner's pick, so the number means something
--     from day one);
--   - the exact number, also when it's small (the owner's pick, Dec 8, after being told that "1"
--     can give away who it is when you know where your friend went);
--   - worked out live from presence, nothing stored: no history, no "busier than usual";
--   - nobody is ever named: only the total leaves the database.


-- ===========================================================================
-- 1. The switch
-- ===========================================================================

alter table public.profiles
  add column counted_on_campus boolean not null default true;

-- Only you can change yours (the existing "update their own profile" policy). People who can see
-- your profile can read it like the rest of it; it says nothing about where you are.
grant update (counted_on_campus) on table public.profiles to authenticated;


-- ===========================================================================
-- 2. The number
-- ===========================================================================

-- How many people are counted right now (0 or more, never NULL).
-- SECURITY DEFINER because RLS only lets you read the presence of people you may see; this
-- function reads everyone's but only ever hands out the total.
create function public.campus_count()
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;

  return (
    select count(*)::integer
    from public.presence p
    join public.profiles pr on pr.id = p.user_id
    where p.status = 'at_uni'
      and p.updated_at > now() - interval '12 hours'
      and pr.counted_on_campus
  );
end;
$$;

revoke execute on function public.campus_count() from public, anon;
grant execute on function public.campus_count() to authenticated;
