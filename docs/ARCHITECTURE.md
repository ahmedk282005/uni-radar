# How Campus Radar works

What runs where, who hosts it, and what happens when someone arrives at campus.
For the reasons behind each choice, see the decisions log in `docs/DECISIONS.md`.

## The pieces

```
 ┌──────────── your friends' phones ───────────┐
 │  Android (APK) and iPhone app (TestFlight)  │
 │  - one codebase: screens for both           │
 │  - geofencing (the phone watches            │
 │    2 circles)                               │
 │  - stores login, log,                       │
 │    unsent status                            │
 └────────┬───────────────────────┬────────────┘
          │ HTTPS (status only,   │
          │ never a position)     │
 ┌────────▼───────────────────────▼────────────┐
 │  Supabase  (company hosting the backend,    │
 │  servers in Frankfurt, AWS eu-central-1)    │
 │  - Auth: accounts, passwords, login tokens  │
 │  - Postgres database: 35 tables (profiles,  │
 │    presence, groups, friends, plans, …)     │
 │  - Row-level security: who may read/write   │
 │  - Data API: the app's requests become SQL  │
 │  - Realtime: pushes status changes live     │
 │  - Storage: profile photos (private bucket) │
 │  - Edge Functions: push notifications       │
 │    (via Expo push), old Shortcuts links,    │
 │    campus events import                     │
 └─────────────────────────────────────────────┘

 The Mensa tab reads the menu straight from OpenMensa (openmensa.org, a free public menu API
 fed from the Studierendenwerk Hamburg's website): phone → OpenMensa, no Supabase involved.
 The Wallet tab (library card, enrollment certificate PDF) lives in the phone's storage and
 never talks to our server. TUNE messages (#333) come straight from TUNE too (phone → TUNE): the
 student's private feed link (RSS) is read on the phone, in the app and in a background task
 (`tune-messages/tune-task.ts`, sharing expo-background-task's 15-minute run with the campus
 re-check), and new messages become local notifications. The link never reaches our server. The timetable (#227, parked: hidden for now) would read TUNE's own server, through
 the student's personal calendar link (phone → TUNE), with the same calendar reader as the
 events import (`supabase/functions/_shared/ics.ts`).
 Campus events come from public calendars (.ics files): the AStA's and the student councils'
 (Google Calendar, the AStA's Nextcloud) and TUHH's. Supabase's `import-events` function reads
 them at most once an hour per source; phones only ever talk to Supabase.

 Behind the scenes (not involved while people use the app):
 - GitHub: the code, automatic tests (CI), the download page (Pages), APK files (Releases)
 - Expo (EAS): builds the APK in the cloud, hosts over-the-air updates
```

There is no server of our own. **Supabase is the server**: a hosted Postgres database with
login, an automatic API and live updates around it. Everything a "backend" would do is either
a table rule (row-level security) or a small SQL function in `supabase/migrations/`.

## Who owns what

| Service | Account | Holds | Cost now |
|---|---|---|---|
| Supabase | yours (project "uni-radar") | all user data | free plan |
| Expo | yours (`ahmeddkhamiss`) | build machines, update hosting | free plan |
| GitHub | yours (`ahmedk282005`) | code, tests, download page, APKs | free (public repo) |
| Apple Developer Program | yours | the iPhone app's signing, TestFlight, push key | 99 USD a year |
| Firebase | yours (project "Uni Radar") | only the Android push key (FCM), uploaded to Expo; no data | free |

Keys: the **publishable key** is inside the app. It's public by design: by
itself it can't read anything, every request is checked against the row-level security rules.
The **secret key** bypasses those rules; it only exists inside Supabase (the Edge Function
uses it) and never in the app or in Git.

## What happens when…

**Someone signs up.** The app first checks the password against known data leaks (only 5
characters of its hash leave the phone), then sends email + password to Supabase Auth. Supabase
stores the password hashed (bcrypt) and emails a confirmation link; opening it confirms the email and
brings the person back into the app (`uniradar://confirm-email?code=…`) with a one-time code. The
app turns the code into a login (valid 1 hour, renewed automatically) together with a secret it kept
when it asked for the email (PKCE, #291), so the link is useless to anyone else, including another
app that catches it. The "Forgot password?" link works the same way and only on the phone that asked
for it. A database trigger creates their `profiles` row (name) and their one `presence` row (status).

**Someone joins a group.** The app calls `join_group(code)`, a SQL function that checks the
code (and the 10-wrong-codes-per-hour limit) and adds a `group_members` row.

**Someone adds a friend.** Everyone has a personal friend code (`my_friend_code()`, made on
first use, renewable). The other person types it, or opens the link or QR, and the app calls
`send_friend_request(code)`, which checks the code (the same 10-wrong-codes-an-hour limit as
groups) and stores a pending row in `private.friendships`, unreadable by apps. Until it's
accepted both only see each other's name, through `my_friend_requests()`. Accepting
(`answer_friend_request()`) makes `private.my_people_ids()`, which the `profiles` and `presence`
policies use, include each other, so the radar, Realtime updates, pings and arrival bells work
like in a shared group. "Not now" is stored as declined but shown to the sender as still
waiting; unaccepted requests expire after 14 days and a daily `pg_cron` job deletes them.
`remove_friend()` ends it for both at once.
The app keeps the lists in `MyFriendsProvider` and loads them again every minute while it's open,
when it comes back to the foreground and on pull-to-refresh: the friendship tables are private,
so Realtime can't announce a new request. A friend link is the invite page (`/uni-radar/app/`) with
`?friend=CODE`, kept on the phone through sign-up like a group invite (`?join=`), then a sheet
asks before sending. Anyone with a group, a friend or an open request gets past the start screen,
and so does anyone who tapped "Look around first" there (#268, remembered per account on the phone
in `uni-radar.looked-around`).

**An Android user arrives at campus (app closed).**
1. Android itself (Google Play services) watches two circles around the campus: 300 m and 450 m.
   The app doesn't run and reads no positions while waiting.
2. Crossing into the inner circle wakes the app's background task for a few seconds.
3. It notes the event on the phone, decides "at uni", and sends just that to the `presence`
   row. If the phone is offline, it keeps the status and retries later.
4. The database stamps the time; Realtime pushes the change to every friend whose app is
   open, and their list updates. Your own open screens don't wait for Realtime: a save made on
   this phone tells them directly (`own-presence-events.ts`), because right after the app comes
   back to the foreground the live connection is often still reconnecting.
5. Leaving the outer circle does the same with "not at uni". Two circles instead of one stop
   the status flickering at the edge.
6. "Not at uni" → "at uni" is an arrival: a trigger notes it in `private.arrivals` (one row per
   person, overwritten). The app then calls the `arrival-notify` Edge Function (the
   `status-link` function of the old Shortcuts links does the same itself), and `claim_arrival_notifications()` hands out
   each arrival once, to friends who tapped the bell next to the person's name, if that person
   allows it, hasn't kept them out and is still at uni. "Lena is at uni", never where.

**Someone with the old Shortcuts automations arrives.** Before the iPhone app, iPhones used a
web version of the app (retired Dec 9, 2026): iOS's Shortcuts app watched the campus and ran an
automation that opened the person's secret status link, and the `status-link` Edge Function
checked the link and set their status. Links made back then still work until they're turned off
(#137); no new ones can be made.

**A notification is sent.** A phone that turned notifications on in Settings registers its
Expo push token (`register_push_token`, stored in `private.push_tokens`, unreadable by apps).
An Edge Function looks up the tokens of the people to notify and posts the message to Expo's
push service, which delivers it through Google (FCM) on Android or Apple (APNs) on iPhone with
the credentials kept in the EAS project. Supabase never holds Firebase or Apple keys, and a
message never contains a position. Tokens Expo reports as dead are deleted. Each token also
carries the phone's language (`en` or `de`, sent by the app with the token and again whenever
the language changes in Settings), and `sendPush` words the message once per language
(`_shared/messages.ts`), so a German phone gets "Jonas fragt: Mensa um 12:30". The sign-in emails
(confirm, reset) pick their language from `user_metadata.language`, which the app saves in the
account; the templates in `supabase/templates/` and their subjects test it with a Go-template `if`.

**Someone with "Show my building" on is on campus (Android).** After each detection check
(arrival, app opened, background re-check) the phone takes one position reading, matches it to
the TUHH building outlines stored in the app (OpenStreetMap), and sends only the letter ("K"),
or nothing when the reading is too imprecise or between two buildings. The position itself is
never stored or sent. Leaving campus, ghost mode or the manual switch removes the building.

**Someone opens the radar.** The app asks the Data API for the members of all their groups
with their statuses and notes, their friends (`my_friends()`), and the current plans of those
groups; friends who share no group with them get their status from one more request. Row-level
security only returns people who share a group with them or are their friends, and plans of
their own groups. The phone merges people who are in several groups or both a friend and a group
member, counts each person once for the headline, and hides notes from before today. A status older than 12 h shows as "Unknown" instead of "At uni" (phone died on
campus).

The same load asks `campus_count()` for the campus number (#100), and the radar asks again
every 2 minutes while it's open. That SQL function reads everyone's `presence` (row-level
security would only show your groups, so it runs with its owner's rights), counts who is at uni
with a fresh status, isn't hidden and hasn't turned off "Show me in Everyone"
(`profiles.counted_on_campus`, "Count me on campus" before #122), and hands out only that total.
Nothing is stored and no name leaves the database.

Everyone (#122) works the same way: the same load asks `everyone_at_uni()`, which returns one row
per person in that count whom you can't already see (not you, not your groups, not your friends,
via `private.my_people_ids()`), with nothing but their avatar from `private.everyone_avatars`,
sorted by avatar rather than arrival. The radar puts those avatars after the people you know, on
the rings and as one line in "At uni now", only on Everyone. Avatars are handed out at
random when a profile is created (a trigger), changed only through `set_my_everyone_avatar()`,
which accepts only the 36 animals in `private.everyone_avatar_choices()`; the app's copy of that
list (`src/features/everyone/avatars.ts`) is checked against the migration by a unit test.
`campus_counts()` gives the campus map (#125) the same people counted per building id the app
knows, with everyone else as "somewhere on campus".

Profile photos (#321) are the one thing that isn't a database row: files in Supabase Storage, a
private bucket `avatars`, one file per person at `<user id>/photo.jpg`. Storage keeps a row per file
in `storage.objects` and asks that table's row-level security for every upload, download and
delete, so the same "who sees whom" rules apply: you may write only your own file; your groups and
friends (`private.can_see_photo_of()`: `my_people_ids()` minus blocks either way) may only
download it (`storage.allow_only_operation('object.get_authenticated')` refuses signed links and
listing). At sign-in, when groups or friends change and when the app comes back to the front,
`PeoplePhotosProvider` asks `people_photos()` who among your people has a photo and since when, and
puts a lookup into `AvatarPhotoContext`; every `<Avatar>` in the app asks it by user id and draws
the photo with `expo-image` over the initials (the request carries the person's login token; the
"since when" is in the address and the cache key, so a new photo is downloaded once, an old one
comes from the phone's cache). Everyone's anonymous animals never go through `<Avatar>`, so no
stranger ever gets a photo. Before upload the phone makes a 512 px JPEG and strips its metadata
(`src/features/photos/jpeg-metadata.ts`). Deleting a file only works through Storage (its own
trigger refuses SQL deletes, which would leave the file behind), so the app removes the photo
before `delete_my_account()`, which refuses while it's still there.

The campus map (#125) draws without a map library or SVG (both would need a new app install):
`scripts/render-campus-map.mjs` turns each outline in `src/constants/campus-buildings.ts` into a
white-on-transparent PNG (4 pixels per metre, north up) in `assets/campus-map/`, and the app tints
them with the theme's colours (`Image tintColor`), so light and dark mode share the pictures and
they ship in an over-the-air update. `map-geometry.ts` places them (metres from a fixed point on
campus) and finds where each number goes (the point deepest inside the outline); `map-view.ts`
holds the pinch, drag and double-tap maths as plain functions with tests, run on the UI thread by
Reanimated. A unit test checks that the pictures still match the outlines.

**The home-screen widget shows a number (Android).** The widget can't run code or load data by
itself: Android draws it from the last content the app gave it (`expo-widgets`, which keeps it in
the app's own phone storage, and draws it in a small separate JavaScript engine). The app hands it
"3 friends at uni" plus the time whenever the radar loads, and the background re-check (only with
automatic detection on) loads the same members to refresh it. Only the number and the time are
stored, never a name; signing out replaces it with "Open Campus Radar". Its words are in the app's
language (English or German) as of the last refresh. A tap on it opens the app (a small provider
class from `plugins/with-home-screen-widget.js`).

**Someone posts a plan.** `create_plan()` checks they're in the group and that the time is
today, stores the plan and marks them as "in". The app then asks the `plan-notify` Edge
Function to tell the group; `claim_plan_notification()` lets each plan notify once, only when
its poster asks within 10 minutes, at most 5 plans per person an hour, and returns everyone
else in the group. Phones with notifications on show "Jonas asked: Mensa at 12:30" with
"I'm in" / "Not today" buttons; a press answers through `answer_plan()` without opening the app
(a background task when the app is closed). Friends answer in the app through `answer_plan()`
too. An hour after its time the plan disappears (row-level security), and a `pg_cron` job
deletes it.

**Someone pings a friend.** The wave button next to a friend in "At uni now" calls the `ping`
Edge Function with the friend and one of four fixed choices. `claim_ping()` checks that the two
share a group or are friends, that the friend is at uni right now (someone in ghost mode is "hidden", so can't
be pinged), at most one ping per friend every 10 minutes and 10 an hour, and notes the ping in
`private.pings` for those limits; a `pg_cron` job deletes rows older than an hour. The friend's
phone shows "☕ Jonas: Coffee?", never a place.

**Someone sends a friend request.** When `send_friend_request()` answers "pending", the app calls
the `friend-request-notify` Edge Function with the other person's id.
`claim_friend_request_notification()` checks that the caller sent that person a request in the
last 10 minutes that still waits for an answer, that this sender hasn't notified them in the last
14 days and hasn't sent 10 such notifications this hour, and notes it in
`private.friend_request_notifications` (a `pg_cron` job deletes rows older than 14 days). Their
phone shows "Jonas wants to be friends on Campus Radar"; tapping it opens the Groups tab, where the
request waits with Accept / Not now. The function answers the sender the same whether anything was
sent, so they learn nothing about the other phone.

**Someone opens the campus events.** The app calls the `import-events` Edge Function, then
loads the events. For each source in `_shared/event-sources.ts` (`asta`: the AStA's 11 calendars;
`tuhh`: TUHH's), `claim_event_import()` lets the function through only if that source wasn't read
in the last hour (so the calendars hear from us hourly at most, however many phones ask); it
downloads the source's `.ics` files at once, reads them with `_shared/ics.ts` (plain TypeScript,
unit-tested: repeating events, time zones, all-day events, TUHH's multi-day events), merges them
with `mergeCalendars()` (meetings left out, an event the "all events" collection shares with a
council's calendar kept once) and `save_events()` stores the next four weeks: new events added,
known ones updated, cancelled ones deleted (not when one of the calendars didn't answer, so its
events and who's going to them survive a hiccup). "I'm going" goes through `set_event_going()`. The app reads `event_going` for the names
of your groups and friends (row-level security hides everyone else) and `event_going_counts()` for
the number. A nightly `pg_cron` job deletes events a day after they end, with who was going.

**Someone rates a Mensa dish (#245).** On today's menu the app calls `rate_mensa_dish(dish,
stars)` with the name it shows (OpenMensa's name without the allergen codes); the server sets the
day itself (Europe/Berlin), so only today's dishes can be rated, and keeps one row per person,
day and dish in `private.mensa_ratings` (0 stars deletes it, at most 30 dishes a day).
`mensa_dish_ratings(dishes)` returns, for the dishes on screen, today's average and count, your
own stars and the earlier days' average and count, never who. An hourly pg_cron job
(`fold-mensa-ratings`) moves every earlier day's ratings into `private.mensa_dish_totals` (dish
name, star sum, count; no people, no dates) and deletes them, so no one's eating history is kept.

**Study spaces (#222) are gone from the app** (owner, Dec 11). Their database part
(`report_study_space()`, `study_space_reports()`, `private.space_reports`, `private.space_report_log`)
is still live until a cleanup migration with the owner's yes; nothing in the app calls it.

**Ghost mode.** Sets the status to `hidden` on the server and a flag on the phone. Every
code path that sends a status skips hidden rows, so nothing can switch it back by accident.

**Counting usage (#175).** No analytics library: the database counts it itself, in
`private.usage_daily`, one row of plain numbers per day (German days). When the app comes to the
front it calls `note_app_open()` once a day; a presence row turning or staying "at uni" fires a
trigger; a new or deleted profile fires another. Each of these keeps one date per person in
`private.last_active` (last day opened, last day at uni, overwritten) and adds one to the day's
counter only the first time that day. The plan clean-up job counts expired plans, and how many
got a second "I'm in", right before deleting them. At minute 59 of every hour `record_usage()`
fills the day's 7- and 28-day numbers, the most people at uni at once and four-week retention
(of the people who signed up 28 days earlier, how many opened the app in the last 7 days).
`private.usage_weekly` adds the days up by week. Nothing of this is readable from the app.

## What's stored

| Where | What | Not stored |
|---|---|---|
| Supabase: account | email, hashed password (bcrypt), name, app language, profile photo if you added one (Storage, ≤ 200 KB, no metadata), which terms version you accepted | |
| Supabase: status | current status (+ when it started), the building letter if shared, today's note, until when you're free | positions, location history, old notes |
| Supabase: people | groups, friends, open friend requests (14 days at most), friend code, whom you blocked, whom you follow for arrivals and whom you keep out | |
| Supabase: activity | current plans and answers, "I'm going" (until a day after the event), today's Mensa ratings (then anonymous totals), today's campus mood, reports (90 days) | old plans, who rated what on earlier days |
| Supabase: running the service | push tokens with their language, short-lived notification records (an hour to 14 days), the number of missed pings, wrong-code attempts, the last day the app was opened and the last day at uni, daily usage totals (numbers only), today's "I'm here" tap total (no names) | who did what on which day |
| Supabase: campus | campus events from public calendars, when each calendar was last read | |
| Phone | login token, appearance and language choice, "Show my building" choice, last building sent, unsent status, detection log (times and events, no positions), the Wallet (library card number, enrollment certificate PDF), the TUNE feed link and messages, the home-screen widget's number and "Updated" time (Android) | positions, names on the widget |
| Expo / GitHub | app code and builds | user data |
| Expo, Google, Apple (in transit) | push messages on their way to the phone ("Lena is at uni") | positions |

The complete list of tables with their columns is in `docs/SPEC.md` (section 8).

## Shipping changes

- **Two update channels**: the maintainer's phone runs a `preview` APK, friends run the
  `production` APK from the download page. Every change reaches the maintainer's phone first.
- **JS-only change** (screens, texts, logic): `eas update` to `preview` → checked on the
  maintainer's phone → `eas update:republish` to `production` → friends get it the next time they
  open the app (the loading screen waits a few seconds for it) or come back to it after a break.
  While the app is open it also looks every few minutes and whenever it comes back to the front;
  a new version found then (or any it didn't switch to by itself) is offered by a "New version
  ready · Restart" banner (#114, #143).
- **Native change** (new library, permission): new EAS builds (`preview` for the maintainer,
  `production` for friends) → `release-android.sh` with the `production` APK → friends download
  again from the page (the app tells them: `site/latest-version.json` lists the newest install per
  platform, and an older install shows "New version available · Update", #264). The iPhone app gets a new build the same way (`eas build --platform ios
  --profile production --auto-submit`), which lands in TestFlight; the exact steps are in the
  `release` skill (`.claude/skills/release/SKILL.md`).
- **Fresh APK when updates pile up**: a new install starts with the JS inside its APK. APKs with
  the update check from #81 switch to the latest update during their first start if it arrives
  within a few seconds (older APKs only on their second start), so the APK is still rebuilt
  whenever it lags far behind the latest update.
- **Version numbers** (`MAJOR.MINOR.PATCH`): each over-the-air update gets the next patch number
  (1.1.0 → 1.1.1), each build that has to be installed the next minor (1.1.3 → 1.2.0).
  `scripts/version.js` writes the number into `app.json`; when that merges, the "Tag release"
  workflow tags the commit `vX.Y.Z`, and the update or build is made from exactly that tag. A tag
  exists only once, so two releases can't take the same number. The number isn't
  part of the runtime fingerprint, so raising it never cuts installed apps off from updates.
- **Database change**: new migration → tested locally (`npm run test:db`) → `db push` to the
  live project.
- **Download page**: a push to `master` that changes `site/` → GitHub Pages publishes it. Under
  `/app` (the web version's old address) a small page forwards links to the app: invite and
  friend QR codes and links (`?join=K7QX3M` → `uniradar://?join=K7QX3M`, `?friend=` the same,
  with the code shown for people without the app; a shared plan adds `#plan=Mensa&at=…Z` after
  the `#`, which browsers never send to a server, and the page passes it on to the app) and the email links (`/app/reset-password`, `/app/confirm-email`, tokens passed on);
  anything else there says "Campus Radar is an app now" with TestFlight and the APK.
