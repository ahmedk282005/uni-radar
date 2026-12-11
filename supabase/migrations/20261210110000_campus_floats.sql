-- "I'm here" floats on the "Campus right now" card: tap a button and your Everyone avatar floats up
-- on every phone watching the radar, like reactions on a live stream. A fun way to show you're on
-- campus.
--
-- How it works: Supabase Realtime Broadcast on the private channel 'campus:floats'. A broadcast is
-- passed from phone to phone and never written anywhere: no table, no rows, no history (privacy
-- rule 2). Realtime asks the policies below once, when a phone joins the channel (and again when
-- its sign-in token is renewed), whether it may listen and whether it may send.
--   - Listen: anyone signed in. Seeing floats while at home shows that campus is lively.
--   - Send: only someone at uni right now (fresh within 12 h, like the campus number) who is in
--     Everyone ("Show me in Everyone" on). Ghost mode sets the status to hidden, so a hidden
--     person can't send (privacy rule 4).
-- A float carries nothing but the sender's own avatar and how many taps it bundles (the app
-- checks both on arrival). No name, no user id, no time beyond "now" (privacy rule 6).
-- Blocks: a float has no sender id, so a blocked person can't be filtered out; all they can see
-- of you is an emoji, the same as anybody else on campus.

-- Whether the caller may send floats right now. SECURITY DEFINER because the caller can't read
-- their own profile flag and presence through every path the policy needs; it only ever answers
-- for the caller.
create function private.can_send_campus_float()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.presence p
    join public.profiles pr on pr.id = p.user_id
    where p.user_id = (select auth.uid())
      and p.status = 'at_uni'
      and p.updated_at > now() - interval '12 hours'
      and pr.counted_on_campus
  );
$$;

-- The policies run as the person joining the channel, so they need to call it.
revoke execute on function private.can_send_campus_float() from public, anon;
grant execute on function private.can_send_campus_float() to authenticated;

create policy "campus floats: signed-in people can watch"
on realtime.messages
for select
to authenticated
using (
  (select realtime.topic()) = 'campus:floats'
  and realtime.messages.extension = 'broadcast'
);

create policy "campus floats: people at uni can send"
on realtime.messages
for insert
to authenticated
with check (
  (select realtime.topic()) = 'campus:floats'
  and realtime.messages.extension = 'broadcast'
  and (select private.can_send_campus_float())
);
