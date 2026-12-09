-- Database tidy-up (#185), from the Supabase advisors and a look at the live grants on Dec 9.
-- No behaviour changes: indexes, primary keys and one privilege that was never used.

-- ===========================================================================
-- 1. Indexes for two foreign keys. Deleting an account deletes these rows too (ON DELETE
--    CASCADE); without an index Postgres reads the whole table to find them. Tiny today, but
--    an official version would have thousands of plans.
-- ===========================================================================

create index plans_created_by_idx on public.plans (created_by);
create index friend_request_notifications_recipient_id_idx
  on private.friend_request_notifications (recipient_id);

-- ===========================================================================
-- 2. Primary keys for the two rate-limit logs. Neither row has a natural key (the same person can
--    ping the same friend twice, minutes apart), so each gets a plain number. Tools and logical
--    replication expect every table to have one. Existing rows get numbers automatically.
-- ===========================================================================

alter table private.pings add column id bigint generated always as identity primary key;
alter table private.invite_code_failures add column id bigint generated always as identity primary key;

-- ===========================================================================
-- 3. Nothing for signed-out visitors, sequences included. Supabase's default privileges gave
--    `anon` USAGE on the id sequences of groups, plans and feedback. The API offers no way to use
--    it, but "nothing for anon" should hold everywhere (CLAUDE.md, security rules), and the
--    schema guards now check it. Signed-in users never needed it either: groups, plans and
--    feedback are only created by security definer functions, which run as the owner.
-- ===========================================================================

revoke all on all sequences in schema public from anon, authenticated;
revoke all on all sequences in schema private from anon, authenticated;

-- And for sequences that future migrations create (as the role running them).
alter default privileges in schema public revoke all on sequences from anon, authenticated;
