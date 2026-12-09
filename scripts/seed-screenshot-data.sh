#!/usr/bin/env bash
# Fills the LOCAL Supabase with made-up friends, groups, notes and plans for README
# screenshots. Never real people, never the live project.
#
#   npm run db:start
#   bash scripts/seed-screenshot-data.sh        # prints the sign-in for "Lena"
#   EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 \
#   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<local key> npx expo start --web
#
# Then: node scripts/take-screenshots.mjs (see its header).
# Running it again adds nothing new for users that exist; reset with `npx supabase db reset`.
set -euo pipefail

api="http://127.0.0.1:54321"
key=$(npx supabase status -o json 2>/dev/null | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).PUBLISHABLE_KEY))')
password="screens-$(openssl rand -hex 6)"
sql() { docker exec -i supabase_db_uni-radar psql -q -v ON_ERROR_STOP=1 -U postgres -d postgres; }

# Sign-up through the local Auth API, so the profile and presence rows come from the same
# trigger as for real users.
for name in Lena Jonas Mia Tim Sara Ali Noah Emma Paul; do
  email="$(echo "$name" | tr '[:upper:]' '[:lower:]')@screenshots.local"
  curl -s -o /dev/null "$api/auth/v1/signup" -H "apikey: $key" -H "Content-Type: application/json" \
    -d "{\"email\":\"$email\",\"password\":\"$password\",\"data\":{\"display_name\":\"$name\"}}"
done

# 30 more made-up people at uni who aren't Lena's friends: they only make the campus number
# ("37 Campus Radar users at TUHH") look like a real campus.
for i in $(seq 1 30); do
  curl -s -o /dev/null "$api/auth/v1/signup" -H "apikey: $key" -H "Content-Type: application/json" \
    -d "{\"email\":\"crowd$i@screenshots.local\",\"password\":\"$password\",\"data\":{\"display_name\":\"Crowd $i\"}}"
done

sql <<'SQL'
create temp table people as
  select p.id, p.display_name as name from public.profiles p
  join auth.users u on u.id = p.id where u.email like '%@screenshots.local';

-- Two groups; Lena and Jonas are in both, so the radar shows the group chips.
insert into public.groups (name, invite_code, created_by)
  select 'Lerngruppe Mathe', 'SCRNA1', id from people where name = 'Lena'
  on conflict (invite_code) do nothing;
insert into public.groups (name, invite_code, created_by)
  select 'Mensa crew', 'SCRNB2', id from people where name = 'Sara'
  on conflict (invite_code) do nothing;

insert into public.group_members (group_id, user_id)
  select g.id, p.id from public.groups g, people p
  where (g.invite_code = 'SCRNA1' and p.name in ('Lena', 'Jonas', 'Mia', 'Tim'))
     or (g.invite_code = 'SCRNB2' and p.name in ('Lena', 'Jonas', 'Sara', 'Ali'))
  on conflict do nothing;

-- Who's at uni, with notes.
update public.presence pr set status = s.status, note = s.note
from (values
  ('Lena', 'at_uni', null),
  ('Jonas', 'at_uni', 'Audimax till 12'),
  ('Mia', 'at_uni', 'library, 2nd floor'),
  ('Sara', 'at_uni', 'coffee anyone?'),
  ('Tim', 'not_at_uni', null),
  ('Ali', 'not_at_uni', null),
  ('Noah', 'at_uni', 'lab until 4'),
  ('Emma', 'not_at_uni', null)
) as s(name, status, note), people p
where p.name = s.name and pr.user_id = p.id;

-- The ones who share their building (shown as "At uni · Mensa (I)").
update public.presence pr set building = b.building
from (values ('Sara', 'I'), ('Jonas', 'K')) as b(name, building), people p
where p.name = b.name and pr.user_id = p.id;

-- The crowd: at uni, so the campus number has something to count.
update public.presence set status = 'at_uni'
where user_id in (select id from auth.users where email like 'crowd%@screenshots.local');

-- ...spread over the campus buildings (most of them at the Mensa and the library), so the
-- campus map has something to show. Weighted by listing some buildings more than once.
update public.presence pr set building = (
  array['I','I','I','I','K','K','K','B','B','E','E','F','A','H','C/D','C/D','G','L','M','N'])[
    1 + (c.n % 20)]
from (select id, row_number() over (order by email) as n from auth.users
      where email like 'crowd%@screenshots.local') c
where pr.user_id = c.id;

-- Arrived at different times, so not everyone is "just arrived". The trigger that stamps
-- status_since is switched off for this one update (local database only).
alter table public.presence disable trigger presence_set_timestamps;
update public.presence pr set status_since = now() - a.ago
from (values ('Mia', interval '2 hours'), ('Sara', interval '40 minutes'), ('Jonas', interval '85 minutes'),
             ('Noah', interval '3 hours')) as a(name, ago), people p
where p.name = a.name and pr.user_id = p.id;
alter table public.presence enable trigger presence_set_timestamps;

-- Friends without a group: Noah and Emma are Lena's friends. (Paul's request to her is added by
-- take-screenshots.mjs just for the Groups shot, so it doesn't push the radar's list down.)
insert into private.friendships (user_a, user_b, requested_by, status)
  select least(l.id, f.id), greatest(l.id, f.id), l.id, 'accepted'
  from people l, people f where l.name = 'Lena' and f.name in ('Noah', 'Emma')
  on conflict do nothing;

-- Two plans, a few answers.
insert into public.plans (group_id, created_by, title, starts_at)
  select g.id, p.id, 'Mensa', now() + interval '25 minutes'
  from public.groups g, people p where g.invite_code = 'SCRNA1' and p.name = 'Jonas'
  and not exists (select 1 from public.plans where title = 'Mensa' and group_id = g.id);
insert into public.plans (group_id, created_by, title, starts_at)
  select g.id, p.id, 'Coffee at the kiosk', now() + interval '70 minutes'
  from public.groups g, people p where g.invite_code = 'SCRNB2' and p.name = 'Sara'
  and not exists (select 1 from public.plans where title = 'Coffee at the kiosk' and group_id = g.id);

insert into public.plan_answers (plan_id, user_id, answer)
  select pl.id, p.id, a.answer
  from (values ('Mensa', 'Jonas', 'in'), ('Mensa', 'Mia', 'in'), ('Mensa', 'Tim', 'out'),
               ('Coffee at the kiosk', 'Sara', 'in'), ('Coffee at the kiosk', 'Ali', 'out'))
       as a(title, name, answer)
  join public.plans pl on pl.title = a.title
  join people p on p.name = a.name
  on conflict do nothing;
SQL

echo "Sign in as lena@screenshots.local with password: $password"
echo "(Only new users get this password; for existing ones, reset with npx supabase db reset.)"
