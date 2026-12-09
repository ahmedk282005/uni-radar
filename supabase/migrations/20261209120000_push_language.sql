-- Notifications in the person's language (#155).
--
-- Notifications are worded on the server ("Jonas asked: Mensa at 12:30"), so the server has to
-- know whether to write German or English. The language belongs to the phone, not the account:
-- it is the app's language setting on that phone ("follow the phone", Deutsch or English), and
-- the same person can have a German phone and an English tablet. So it is stored with the push
-- token, which the app refreshes on every start and whenever the language is changed.
--
-- Only 'en' or 'de': the two languages the app speaks. No location, nothing else new.

alter table private.push_tokens
  add column language text not null default 'en' check (language in ('en', 'de'));


-- The app now sends its language too. The language is optional so apps from before this change
-- (which send only token and platform) keep working: they leave the stored language as it is.
drop function public.register_push_token(text, text);

create function public.register_push_token(token text, platform text, language text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  -- Anything but German counts as English, so a future language never stops notifications.
  chosen text := case when language is null then null when language = 'de' then 'de' else 'en' end;
begin
  if caller is null then
    raise exception 'You must be signed in.' using errcode = '42501';
  end if;
  if platform not in ('android', 'ios') then
    raise exception 'Platform must be android or ios.' using errcode = '22023';
  end if;

  insert into private.push_tokens (token, user_id, platform, language)
  values (token, caller, platform, coalesce(chosen, 'en'))
  on conflict on constraint push_tokens_pkey do update
    set user_id = excluded.user_id,
        platform = excluded.platform,
        -- An old app (no language sent) keeps what a newer app stored; a phone that moved to a
        -- different person starts from English until that person's app says otherwise.
        language = case
          when chosen is not null then chosen
          when private.push_tokens.user_id = excluded.user_id then private.push_tokens.language
          else 'en'
        end,
        updated_at = now();

  -- Nobody has ten phones: keep the ten most recently used, so a buggy or hostile app can't
  -- fill the table.
  delete from private.push_tokens t
  where t.user_id = caller
    and t.token not in (
      select k.token from private.push_tokens k
      where k.user_id = caller
      order by k.updated_at desc
      limit 10
    );
end;
$$;

revoke execute on function public.register_push_token(text, text, text) from public, anon;
grant execute on function public.register_push_token(text, text, text) to authenticated;


-- Edge Functions only: the tokens of these people's phones, now with the language to write in.
drop function public.push_tokens_for(uuid[]);

create function public.push_tokens_for(user_ids uuid[])
returns table (user_id uuid, token text, language text)
language sql
stable
security definer
set search_path = ''
as $$
  select t.user_id, t.token, t.language from private.push_tokens t where t.user_id = any (user_ids);
$$;

revoke execute on function public.push_tokens_for(uuid[]) from public, anon, authenticated;
grant execute on function public.push_tokens_for(uuid[]) to service_role;
