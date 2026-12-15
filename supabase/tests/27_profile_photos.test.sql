-- Profile photos (#321): who may upload, replace, delete and download a photo in the `avatars`
-- bucket, what people_photos() tells whom, and that an account with a photo can't be deleted
-- until the photo is gone. The rows are written the way Storage writes them (as the signed-in
-- user, with storage.operation set per request), so these are the same checks Storage runs.
--
-- alice, bob and dave share a group; carol is alice's friend; eve only sent alice a friend
-- request; frank is a stranger. alice has blocked dave.
begin;
create extension if not exists pgtap with schema extensions;
select plan(38);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@test.local', '{"display_name":"Alice"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@test.local',   '{"display_name":"Bob"}'),
  ('00000000-0000-0000-0000-00000000000c', 'carol@test.local', '{"display_name":"Carol"}'),
  ('00000000-0000-0000-0000-00000000000d', 'dave@test.local',  '{"display_name":"Dave"}'),
  ('00000000-0000-0000-0000-00000000000e', 'eve@test.local',   '{"display_name":"Eve"}'),
  ('00000000-0000-0000-0000-00000000000f', 'frank@test.local', '{"display_name":"Frank"}');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- What Storage does on each request: says which operation it is, then asks the policies.
create function pg_temp.op(operation text) returns void language sql as $$
  select set_config('storage.operation', operation, true);
$$;

create function pg_temp.upload(path text) returns void language sql as $$
  insert into storage.objects (bucket_id, name, owner_id) values ('avatars', path, (select auth.uid())::text);
$$;

-- How many of the given file's rows the current user may see for the current operation.
create function pg_temp.visible(path text) returns integer language sql as $$
  select count(*)::integer from storage.objects where bucket_id = 'avatars' and name = path;
$$;

-- How many rows an update / delete of the given file changed (0 = the policies hid it).
create function pg_temp.replace(path text) returns integer language sql as $$
  with changed as (
    update storage.objects set metadata = '{"size": 1}'
    where bucket_id = 'avatars' and name = path
    returning 1)
  select count(*)::integer from changed;
$$;

create function pg_temp.remove(path text) returns integer language sql as $$
  with gone as (
    delete from storage.objects where bucket_id = 'avatars' and name = path
    returning 1)
  select count(*)::integer from gone;
$$;

grant execute on function pg_temp.op(text) to authenticated;
grant execute on function pg_temp.replace(text) to authenticated;
grant execute on function pg_temp.remove(text) to authenticated;
grant execute on function pg_temp.upload(text) to authenticated;
grant execute on function pg_temp.visible(text) to authenticated;

-- alice, bob and dave in one group.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
create temp table t_group on commit drop as select * from public.create_group('Lerngruppe');
grant select on t_group to authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.join_group((select invite_code from t_group));
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select public.join_group((select invite_code from t_group));
reset role;

-- carol is alice's friend; eve's request to alice is still open; alice blocked dave.
insert into private.friendships (user_a, user_b, requested_by, status, answered_at) values
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000c',
   '00000000-0000-0000-0000-00000000000c', 'accepted', now()),
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000e',
   '00000000-0000-0000-0000-00000000000e', 'pending', null);
insert into private.blocks (blocker_id, blocked_id) values
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000d');

-- The bucket ------------------------------------------------------------------------------------

select is(
  (select row(public, file_size_limit, allowed_mime_types)::text from storage.buckets where id = 'avatars'),
  row(false, 204800::bigint, array['image/jpeg'])::text,
  'the avatars bucket is private, takes JPEG only, at most 200 KB');

-- Uploading -------------------------------------------------------------------------------------

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.op('object.upload');
select lives_ok($$select pg_temp.upload('00000000-0000-0000-0000-00000000000a/photo.jpg')$$,
  'alice can upload her photo');
select throws_ok($$select pg_temp.upload('00000000-0000-0000-0000-00000000000a/second.jpg')$$,
  '42501', null, 'a second file in her own folder is refused (one photo per person)');
select throws_ok($$select pg_temp.upload('00000000-0000-0000-0000-00000000000a/x/photo.jpg')$$,
  '42501', null, 'a subfolder is refused');
select throws_ok($$select pg_temp.upload('photo.jpg')$$,
  '42501', null, 'a file outside any folder is refused');
select throws_ok($$select pg_temp.upload('00000000-0000-0000-0000-00000000000b/photo.jpg')$$,
  '42501', null, 'alice cannot upload into bob''s folder');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select pg_temp.op('object.upload');
select pg_temp.upload('00000000-0000-0000-0000-00000000000d/photo.jpg');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000f');
select pg_temp.op('object.upload');
select pg_temp.upload('00000000-0000-0000-0000-00000000000f/photo.jpg');

-- Replacing ------------------------------------------------------------------------------------

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.op('object.upload_update');
select is(pg_temp.replace('00000000-0000-0000-0000-00000000000a/photo.jpg'),
  1, 'alice can replace her photo');
select throws_ok($$
  update storage.objects set name = '00000000-0000-0000-0000-00000000000a/renamed.jpg'
  where bucket_id = 'avatars' and name = '00000000-0000-0000-0000-00000000000a/photo.jpg'$$,
  '42501', null, 'alice cannot rename her photo into a second file name');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.op('object.upload_update');
select is(pg_temp.replace('00000000-0000-0000-0000-00000000000a/photo.jpg'),
  0, 'bob cannot replace alice''s photo');

-- Downloading ----------------------------------------------------------------------------------

select pg_temp.op('object.get_authenticated');
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000a/photo.jpg'), 1,
  'bob (same group) can download alice''s photo');
select pg_temp.op('storage.object.get_authenticated');
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000a/photo.jpg'), 1,
  'also when Storage names the operation with its storage. prefix');

select pg_temp.op('object.sign');
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000a/photo.jpg'), 0,
  'bob cannot make a signed link to alice''s photo');
select pg_temp.op('object.list');
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000a/photo.jpg'), 0,
  'bob cannot list alice''s folder');
select pg_temp.op('object.copy');
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000a/photo.jpg'), 0,
  'bob cannot copy alice''s photo');
select set_config('storage.operation', '', true);
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000a/photo.jpg'), 0,
  'without a named operation bob sees nothing');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select pg_temp.op('object.get_authenticated');
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000a/photo.jpg'), 1,
  'carol (friend) can download alice''s photo');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.op('object.get_authenticated');
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000a/photo.jpg'), 0,
  'eve (only a friend request) cannot download alice''s photo');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000f');
select pg_temp.op('object.get_authenticated');
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000a/photo.jpg'), 0,
  'frank (stranger) cannot download alice''s photo');
select is((select count(*)::integer from storage.objects where bucket_id = 'avatars'), 1,
  'frank sees no file in the bucket but his own');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select pg_temp.op('object.get_authenticated');
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000a/photo.jpg'), 0,
  'dave (blocked by alice, same group) cannot download alice''s photo');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.op('object.get_authenticated');
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000d/photo.jpg'), 0,
  'alice cannot download the photo of dave, whom she blocked');
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000a/photo.jpg'), 1,
  'alice can download her own photo');
select pg_temp.op('object.sign');
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000a/photo.jpg'), 1,
  'alice may make a signed link to her own photo');

-- Signed-out visitors.
reset role;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select pg_temp.op('object.get_authenticated');
select is(pg_temp.visible('00000000-0000-0000-0000-00000000000a/photo.jpg'), 0,
  'signed-out visitors cannot download a photo');
reset role;

-- people_photos() ------------------------------------------------------------------------------

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select set_eq($$select user_id from public.people_photos()$$,
  array['00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000d']::uuid[],
  'bob learns that alice and dave (his group) have photos, not frank');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select set_eq($$select user_id from public.people_photos()$$,
  array['00000000-0000-0000-0000-00000000000a']::uuid[],
  'alice learns about her own photo, not that of dave, whom she blocked');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select is_empty($$select user_id from public.people_photos() where user_id = '00000000-0000-0000-0000-00000000000a'$$,
  'dave, whom alice blocked, does not learn that she has a photo');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select is_empty($$select user_id from public.people_photos()$$,
  'eve (friend request only) learns about nobody''s photo');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000f');
select set_eq($$select user_id from public.people_photos()$$,
  array['00000000-0000-0000-0000-00000000000f']::uuid[], 'frank learns only about his own photo');
reset role;
select set_config('request.jwt.claims', '', true);
select throws_ok($$select public.people_photos()$$, '42501', null, 'people_photos needs a signed-in caller');
select ok(not has_function_privilege('anon', 'public.people_photos()', 'execute'),
  'signed-out visitors cannot call people_photos');
select ok(not has_function_privilege('anon', 'private.can_see_photo_of(text)', 'execute'),
  'signed-out visitors cannot call can_see_photo_of');

-- Deleting -------------------------------------------------------------------------------------

-- Storage's own trigger refuses SQL deletes unless it is Storage deleting (the file goes too).
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select set_config('storage.allow_delete_query', 'true', true);
select pg_temp.op('object.delete_many');
select is(pg_temp.remove('00000000-0000-0000-0000-00000000000a/photo.jpg'),
  0, 'bob cannot delete alice''s photo');

-- Account deletion waits for the photo.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select throws_ok($$select public.delete_my_account()$$, 'UR409', null,
  'alice cannot delete her account while her photo is still stored');
reset role;
select ok(exists (select 1 from auth.users where id = '00000000-0000-0000-0000-00000000000a'),
  'her account is still there');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.op('object.delete_many');
select is(pg_temp.remove('00000000-0000-0000-0000-00000000000a/photo.jpg'),
  1, 'alice can delete her photo');
select lives_ok($$select public.delete_my_account()$$, 'then she can delete her account');
reset role;
select ok(not exists (select 1 from auth.users where id = '00000000-0000-0000-0000-00000000000a'),
  'her account is gone');

select * from finish();
rollback;
