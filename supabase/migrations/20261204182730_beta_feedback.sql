-- Beta feedback from the app: a text box on the radar and in Settings.
--
-- - Write-only for the app, through send_feedback(): signed-in users can send feedback but
--   never read any, not even their own (the maintainer reads it in the Supabase dashboard).
-- - user_id is the sender, set by the function from auth.uid(), or null when they chose
--   "anonymous". Nothing else about the sender (platform, version) is stored, because in a
--   group this small it would make "anonymous" easy to guess.
-- - Named feedback is deleted with the account (cascade); anonymous feedback has no owner and
--   stays.

create table public.feedback (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete cascade,
  message text not null check (char_length(btrim(message)) between 1 and 2000),
  created_at timestamptz not null default now()
);

-- Makes the cascade on account deletion cheap.
create index feedback_user_id_idx on public.feedback (user_id);

-- RLS on with no policies: the app can't touch the table directly at all.
alter table public.feedback enable row level security;

revoke all on table public.feedback from anon, authenticated;
grant select, insert, update, delete on table public.feedback to service_role;

create function public.send_feedback(message text, anonymous boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
begin
  if caller is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;

  insert into public.feedback (user_id, message)
  values (case when anonymous then null else caller end, btrim(message));
end;
$$;

revoke execute on function public.send_feedback(text, boolean) from public, anon;
grant execute on function public.send_feedback(text, boolean) to authenticated;
