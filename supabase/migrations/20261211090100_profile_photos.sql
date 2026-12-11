-- Profile photos (#321, owner's idea, Dec 11): a photo of yourself, so friends recognise you on
-- the radar at a glance. Owner's choices: the photo is optional, and it is seen by exactly the
-- people who already see your name (your groups and your accepted friends). People you don't know
-- (Everyone) keep seeing only your anonymous animal (CLAUDE.md privacy rule 6).
--
-- Where photos live: Supabase Storage, a private bucket `avatars` with ONE file per person,
-- `<user id>/photo.jpg`. Storage keeps one row per file in storage.objects, and its row-level
-- security decides every upload, download and delete:
--   - Your own file (exact name, nothing else in the bucket): upload, replace, view, delete.
--     Pinning the name means one account can hold one small file, never thousands.
--   - People who see you (private.my_people_ids(), minus blocks either way): DOWNLOAD only.
--     Storage asks the same SELECT policy for downloading, listing and making a signed link (a
--     link that works for anyone who has it); storage.allow_only_operation() lets only the
--     download through, so nobody can turn a friend's face into a link that keeps working after
--     the friendship ends.
--   - Everyone else, and signed-out visitors: nothing (no policy).
-- The bucket only takes JPEG files up to 200 KB. The phone makes a 512 px square and strips the
-- file's metadata (EXIF with GPS, XMP, ...) before uploading, so no location leaves the phone
-- (privacy rule 1). The server can't look inside the file: it trusts the declared type.
--
-- The app learns who has a photo, and since when (so phones fetch a new one only after a change),
-- from people_photos(): the file rows themselves, so there is nothing to keep in sync.
--
-- Deleting a file must go through the Storage API: a SQL delete is refused by Storage's own
-- trigger (it would leave the file itself behind). So the app removes the photo before deleting
-- the account, and delete_my_account() refuses while one is still there (errcode UR409).


-- ===========================================================================
-- Bucket
-- ===========================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 204800, array['image/jpeg'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;


-- ===========================================================================
-- Who may download whose photo
-- ===========================================================================

-- The folder name of a photo (its owner's id as text) → whether the caller may see that photo:
-- they share a group or are friends, and neither blocked the other. A blocked person in a shared
-- group still sees the name (groups are shared spaces, see reports_and_blocks), but not the face.
-- Anything that isn't an id is simply "no".
create function private.can_see_photo_of(folder text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when folder is null or folder !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then false
    else exists (select 1 from private.my_people_ids() as m (id) where m.id = folder::uuid)
      and not private.is_blocked_between((select auth.uid()), folder::uuid)
  end;
$$;

-- Policies run as the signed-in user, so they need to call it; signed-out visitors don't.
revoke execute on function private.can_see_photo_of(text) from public, anon;
grant execute on function private.can_see_photo_of(text) to authenticated;


-- ===========================================================================
-- Storage policies (storage.objects already has RLS on; it's Supabase's table)
-- ===========================================================================

create policy "Avatars: upload your own photo"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'avatars' and name = (select auth.uid())::text || '/photo.jpg');

create policy "Avatars: replace your own photo"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'avatars' and name = (select auth.uid())::text || '/photo.jpg')
  with check (bucket_id = 'avatars' and name = (select auth.uid())::text || '/photo.jpg');

create policy "Avatars: delete your own photo"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'avatars' and name = (select auth.uid())::text || '/photo.jpg');

-- Replacing and deleting also need SELECT on your own file (Storage reads it first).
create policy "Avatars: see your own photo"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'avatars' and name = (select auth.uid())::text || '/photo.jpg');

create policy "Avatars: your groups and friends may download your photo"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'avatars'
    and storage.allow_only_operation('object.get_authenticated')
    and storage.filename(name) = 'photo.jpg'
    and private.can_see_photo_of((storage.foldername(name))[1])
  );


-- ===========================================================================
-- Who has a photo
-- ===========================================================================

-- The people you see who have a photo (you included), with the time it last changed. Only ids
-- you already know from your groups and friends, so it tells you nothing new about anyone else.
create function public.people_photos()
returns table (user_id uuid, updated_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
begin
  if caller is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;

  return query
    select p.id, coalesce(o.updated_at, o.created_at)
    from (
      select caller as id
      union
      select m.id from private.my_people_ids() as m (id)
      where m.id <> caller and not private.is_blocked_between(caller, m.id)
    ) as p
    join storage.objects o on o.bucket_id = 'avatars' and o.name = p.id::text || '/photo.jpg';
end;
$$;

revoke execute on function public.people_photos() from public, anon;
grant execute on function public.people_photos() to authenticated;


-- ===========================================================================
-- Account deletion: the photo has to go first
-- ===========================================================================

-- Same as before (20261203000009), plus the photo check: Storage keeps the file after the account
-- is gone, and only the Storage API can delete it, so the app removes it first.
create or replace function public.delete_my_account()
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

  if exists (
    select 1 from storage.objects o
    where o.bucket_id = 'avatars' and o.name = caller::text || '/photo.jpg'
  ) then
    raise exception 'Remove your photo before deleting your account.' using errcode = 'UR409';
  end if;

  delete from public.groups g
  where g.id in (select m.group_id from public.group_members m where m.user_id = caller)
    and not exists (
      select 1 from public.group_members m where m.group_id = g.id and m.user_id <> caller
    );

  delete from auth.users where id = caller;
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
