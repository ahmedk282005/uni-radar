-- Notes: one short line next to your name while you're at uni ("in the library till 3").
--
-- Privacy:
--   - one note per person, a column of the presence row: a new note overwrites the old one,
--     so there is no history (CLAUDE.md privacy rule 2);
--   - the note only exists while you're at uni: leaving campus, going ghost or any other
--     status deletes it, whatever the app sends (trigger + constraint below), so a hidden
--     person can never show one;
--   - readable exactly like presence: you and people who share a group with you.
-- The app also hides a note from before today (the "gone at midnight" rule), because nothing
-- on the server runs at midnight in the user's time zone.

alter table public.presence
  add column note text check (char_length(note) between 1 and 40),
  -- When the note was written; stamped by the trigger, used for the midnight rule.
  add column note_set_at timestamptz;

-- Replaces the function from the presence_since_and_realtime migration: same timestamps as
-- before, plus the note rules.
create or replace function private.set_presence_timestamps()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();

  if new.status is distinct from old.status then
    new.status_since = now();
  else
    -- Only this trigger decides status_since, even for an admin editing the row.
    new.status_since = old.status_since;
  end if;

  -- A note belongs to being at uni today. Anything else removes it.
  if new.status <> 'at_uni' then
    new.note = null;
  end if;

  if new.note is null then
    new.note_set_at = null;
  elsif new.note is distinct from old.note then
    new.note_set_at = now();
  else
    new.note_set_at = old.note_set_at;
  end if;

  return new;
end;
$$;

-- A second lock in case the trigger is ever changed: the table itself refuses a note outside
-- "at uni".
alter table public.presence
  add constraint presence_note_only_at_uni check (status = 'at_uni' or note is null);

-- The existing "update your own row" policy applies; this only adds the column to what the
-- app may write. note_set_at stays trigger-only.
grant update (note) on table public.presence to authenticated;
