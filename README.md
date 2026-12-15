# Campus Radar

[![CI](https://github.com/ahmedk282005/uni-radar/actions/workflows/ci.yml/badge.svg)](https://github.com/ahmedk282005/uni-radar/actions/workflows/ci.yml)
![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-RLS-3FCF8E?logo=supabase&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**See at a glance which of your friends are on campus right now — without anyone having to type a thing.**

Campus Radar is a privacy-first app for private friend groups at
[TUHH](https://www.tuhh.de) (Hamburg University of Technology). It detects when a friend
arrives on or leaves campus and shows the group who's at uni right now. It's an independent student
project, not an official TUHH app.

**Try it:** [ahmedk282005.github.io/uni-radar](https://ahmedk282005.github.io/uni-radar/):
Android APK, or the iPhone app on TestFlight.
You need an invite code from a group to see anyone.

> 🚧 **In beta with friends** since December 2026, on Android (APK) and iPhone (TestFlight).
> Automatic detection, ghost mode, groups and friends, the radar with notes, plans and
> "I'm free", Everyone and the campus map, the Campus tab (events, Mensa with ratings), the
> Wallet (library card, TUNE messages), notifications, report and block, terms of use, German
> and English are done. Next: a closed test in Google Play in January, the 1.2.0 install
> (home-screen widget, app lock, adding a profile photo) and the groundwork for an official
> university app. See the [roadmap](#roadmap).

<p align="center">
  <img src="docs/screenshots/radar-light.png" width="190" alt="The radar on a glowing teal panel: the Everyone, Friends and Groups switch on top, '34 people at uni right now' in big, you in the middle of a round radar with friends at uni and an anonymous animal avatar on its rings, the I'm here button and tap counter in its corners, and the plans right under it">
  &nbsp;
  <img src="docs/screenshots/campus-map-light.png" width="190" alt="The TUHH campus map: building outlines with the number of people in each one, 35 people at TUHH right now">
  &nbsp;
  <img src="docs/screenshots/groups-light.png" width="190" alt="The Groups tab: a friend request to accept, two friends without a group, and two groups with faces, 'at uni now' counts and invite codes">
  &nbsp;
  <img src="docs/screenshots/mensa-light.png" width="190" alt="The Mensa tab: today's menu with counters, student prices and vegan or vegetarian tags, the other days as chips">
</p>
<p align="center">
  <img src="docs/screenshots/radar-dark.png" width="190" alt="The same radar in dark mode, on a deeper teal panel">
  &nbsp;
  <img src="docs/screenshots/plans-dark.png" width="190" alt="Plans in dark mode as cards that slide sideways: 'Mensa' with I'm in and Not today buttons and a ⋯ button, the next plan peeking in, above the list of friends at uni">
  &nbsp;
  <img src="docs/screenshots/status-dark.png" width="190" alt="Your status sheet in dark mode: at uni, not at uni or ghost mode, plus a note for your friends">
  &nbsp;
  <img src="docs/screenshots/wallet-dark.png" width="190" alt="The Wallet tab in dark mode: the library card as a barcode with a Show at the desk button, and the enrollment certificate">
</p>
<p align="center"><sub>Light: radar (Everyone) · campus map · Groups with friends · Mensa menu<br>Dark: radar · plans · your status and a note · wallet<br>Made-up people on a local test database, made with <code>scripts/take-screenshots.mjs</code></sub></p>

---

## Why

Every day the same question in our group chat: *"Bist du an der Uni?"* — and half the time
nobody answers. Campus Radar replaces that question with a list that keeps itself up to date.

## Features

✅ done · 🧪 being tested with friends · 🛠️ in progress · ⏸️ parked

### On campus: the radar and your status

| | Feature | Status |
|---|---|---|
| 📡 | **Radar**: the answer first in big ("34 people at uni right now"), then you in the middle of a round radar with people at uni on its rings, all on a glowing teal panel; everyone counted once; one switch on top: **Everyone · Friends · Groups** (on Groups, "All groups ▾" picks one group); plans slide sideways right under it, then who's at uni, the campus card and at most one prompt | ✅ |
| 🏠 | **Home-screen widget** (Android): "3 friends at uni" with when it was last checked, counted like the radar (people you know, never strangers), no names, in English or German; refreshed whenever the app runs (also every 15 minutes in the background with automatic detection on), a tap opens the app. Comes with app 1.2.0 | 🛠️ in progress |
| 📍 | Automatic campus detection via background geofencing, even with the app closed, offline-safe with retries | ✅ |
| ⚡ | Manual at-uni toggle with live updates on friends' phones (Supabase Realtime) | ✅ |
| 👻 | **Ghost mode**: hide from everyone, groups and friends; nothing is sent while it's on, from any code path | ✅ |
| 🏛️ | **Which building** (opt-in, Android): "Mensa (I)" on the radar, "near the Mensa (I)" with since when on the group page, worked out on the phone from OpenStreetMap outlines, hidden when GPS is too imprecise; a card on the radar now and then (never more than every two weeks, three times at most) asks people who keep it off to turn it on | 🧪 being tested |
| 💬 | **Notes** while at uni ("library till 3"), gone when you leave campus or at midnight | ✅ |
| ☕ | **"I'm free"**: one tap tells friends you have time for 30 min, 1 or 2 hours ("Lena · free till 13:30"), ends by itself | 🧪 being tested |
| ✨ | Friends pop up on the radar and slide along its rings as others come and go; new rows and plans fade in. All of it off with the phone's "Remove animations" / Reduce Motion | ✅ |

### Everyone and "Campus right now"

| | Feature | Status |
|---|---|---|
| 🦊 | **Everyone**: the radar opens on everyone at uni at TUHH, people you know by name, everyone else as an animal avatar (never a name); asked once on first open, pick your avatar or leave Everyone in Settings | ✅ |
| 🏫 | **Campus number**: "37 Campus Radar users at TUHH" under the radar, nobody named, never counting ghost mode; leave yourself out in Settings | 🧪 being tested |
| 🗺️ | **Campus map**: "Map" on the campus card opens TUHH drawn in the app's colours from the OpenStreetMap outlines, with how many people are in each building right now (numbers only, no dots); pinch, drag, double tap, tap a building for its name | ✅ |
| 🙋 | **"I'm here" floats**: at uni, tap the round "I'm here" button next to the radar as often as you like and your avatar floats up live on everyone's radar (Supabase Realtime Broadcast, nothing stored, only people at uni can send), with a live counter of everyone's taps and goals that get bigger | 🧪 being tested |
| 😎 | **Campus mood and early bird**: pick today's mood on the campus card (everyone sees counts only), a 🌅 for whoever arrived first from 07:00 and is still here (shown to their own people only), and busy buildings glowing on the map | 🧪 being tested |

### Friends, groups and plans

| | Feature | Status |
|---|---|---|
| 👥 | Private groups with short, unambiguous invite codes (e.g. `K7QX3M`), shown as cards with faces and "2 at uni now", and a ready-made invite message with the download link | ✅ |
| 🔳 | **QR invites**: show a group's QR code; friends scan it with *Scan QR code* in the app, or with the phone's Camera app (opens a page with the code and an *Open in Campus Radar* button); an opened invite link waits through sign-up, then asks "Join this group?" | ✅ |
| 🤝 | **Friends without a group**: send a request with someone's friend code, link or QR (no search by name); once they accept, you see each other like in a group of two. Requests show on the Groups tab and the radar, "Not now" stays silent, either side can remove the other. A couple needs no group at all | 🧪 being tested |
| 🧑‍🤝‍🧑 | Several groups, each with a page listing everyone in it and their status; rename, new invite code, leave; delete account | ✅ |
| 🖼️ | **Profile photos**: add a photo of yourself so friends spot you at a glance on the radar, in groups and friend lists; optional (no photo = your initials). Only your groups and friends see it (strangers in Everyone keep seeing your animal, blocking hides it both ways); the phone shrinks it and strips hidden data such as where it was taken before upload. Seeing photos comes as an update, adding one with app 1.2.0 | 🛠️ in progress |
| 🍽️ | **Plans** for one group ("Mensa in 20 min · I'm in / Not today"), gone an hour after their time | ✅ |
| 📨 | **Share a plan** with people who aren't on the app yet: "Mensa at 12:30, come along!" plus a link to a small page with the plan and the group's invite code (in English or German), which opens the app's "Join this group?" with the plan | 🧪 being tested |

### Campus tab and Wallet

| | Feature | Status |
|---|---|---|
| 🍽️ | **Mensa** (Campus tab): today's menu at the Mensa Harburg as one calm list (student prices, vegan/vegetarian tags, one rating per dish), a tap on a dish for allergens and your own stars, the rest of the week behind ‹ ›, after 15:00 tomorrow's first. From [OpenMensa](https://openmensa.org), fetched by the phone itself, kept for offline. **Rate today's dishes** with 1–5 stars and see everyone's average (anonymous; who rated is forgotten after the day) | 🧪 being tested |
| 🎉 | **Campus events** (Campus tab, next to the Mensa): what's coming up at TUHH from the AStA's, the student councils' and TUHH's public calendars (one small picker: All · AStA · TUHH), imported by the server at most once an hour, by day with "I'm going" (your groups and friends see your name, everyone else only a number). One line on the radar when friends are going to something today | ✅ |
| 💳 | **Wallet tab**: your TUB library card as a barcode for the desk and self-checkout, typed in once, shown full screen at full brightness with the screen kept on. Plus the enrollment certificate as a PDF, opened in the phone's PDF viewer. Both stay on the phone only, never uploaded | 🧪 being tested |
| 🔗 | **Stud.IP, TUNE and SOGo** one tap away at the top of the Wallet tab: Stud.IP opens on your courses, TUNE on its start page, SOGo on your TUHH email, all in the phone's browser where you're already signed in (Campus Radar never sees a TUHH password) | 🧪 being tested |
| 🔔 | **TUNE messages** under the TUNE button in the Wallet: paste your private TUNE feed link once and see your messages ("new status" for an exam), with a notification when a new one arrives. The phone reads TUNE directly, also in the background (Android and iPhone decide when, so alerts can be late); the link never leaves the phone | 🧪 being tested |
| 🗓️ | **Timetable** at the top of the Wallet tab: your courses and Gruppenübungen from TUNE (calendar link or `.ics` file), one day at a time, "Now" on the running course, a tap opens your courses in Stud.IP. On the phone only | ⏸️ parked (hidden in the app) |
| 🥗 | **Happy hour reminder** (opt-in): 15 minutes before half-price time at the Cafeteria Harburg (salad, pasta and vegetable bars, soups) and Café insgrüne (snacks), weekdays only, skipping holidays and closures; one switch in Settings | 🧪 being tested |

### Notifications

| | Feature | Status |
|---|---|---|
| 🔔 | Push notifications (Android and iPhone): opt in per phone in Settings, with a test button; sent via Expo push from Supabase Edge Functions | ✅ |
| 🔔 | **Plan notifications**: "Jonas asked: Mensa at 12:30" to the rest of the group, answered with "I'm in" / "Not today" right in the notification | ✅ |
| 🔔 | **"Tell me when Lena arrives"**: a bell next to each friend on the group page, only for friends who turned on "Tell friends when I arrive" (they see who follows them and can keep single people out); once per arrival, never where | ✅ |
| 🔔 | **Quick pings**: a wave button next to each friend at uni sends one notification, 👋 Wave, ☕ Coffee?, 🍽️ Mensa? or 📚 Study together? (no free text; at most one per friend every 10 minutes) | ✅ |
| 🔔 | **Missed pings and plans**: with notifications off, the radar says "You missed 3 pings" / "2 plans made without you" and offers to turn them on (rare: "Not now" = two weeks, third = never) | 🧪 being tested |
| 🔔 | **Friend requests**: "Jonas wants to be friends on Campus Radar"; tapping it opens Groups with the request on top (no Accept button on the lock screen; once per person in 14 days) | 🧪 being tested |
| 🇩🇪 | **Notifications and sign-in emails in your language**: each phone tells the server its app language, so pushes arrive in German or English ("Jonas fragt: Mensa um 12:30"); the confirm and reset emails follow the language saved in the account | 🧪 being tested |

### Account, safety and privacy

| | Feature | Status |
|---|---|---|
| 👤 | Email sign-up / sign-in, session kept across app restarts | ✅ |
| 🔑 | Forgot password: an emailed link opens the app to choose a new one | ✅ |
| ✉️ | Email confirmation: the link in the email opens the app signed in; "check your inbox" screen with resend | ✅ |
| 🎨 | Branded confirm / reset emails and in-app "Password changed" / "Email confirmed" screens | ✅ |
| 🛡️ | Leaked-password check on sign-up and new passwords ([Pwned Passwords](https://haveibeenpwned.com/Passwords), only 5 hash characters leave the phone) | ✅ |
| 🔒 | Database-enforced privacy: you only ever see people who share a group with you, or friends you accepted | ✅ |
| 🚩 | **Report and block**: report a person or a plan (emailed to the team, deleted after 90 days); blocking ends a friendship and stops requests, pings and arrival alerts, without telling the other person | 🧪 being tested |
| 📥 | **Download your data** (Settings → Account): everything the server keeps about you as one readable JSON file, saved to a folder (Android) or shared (iPhone); one database function that only ever returns your own data | 🧪 being tested |
| 📄 | Privacy policy in English and German ([privacy.html](https://ahmedk282005.github.io/uni-radar/privacy.html), [datenschutz.html](https://ahmedk282005.github.io/uni-radar/datenschutz.html)), linked from Settings → Help & info and sign-up; asked once before you appear in Everyone | ✅ |
| 📜 | Short terms of use in English and German ([terms.html](https://ahmedk282005.github.io/uni-radar/terms.html), [nutzungsbedingungen.html](https://ahmedk282005.github.io/uni-radar/nutzungsbedingungen.html)): 16+, be decent, never check anyone's attendance; accepted once at sign-up (existing accounts on their next open), linked from Settings → Help & info | ✅ |

### The app itself

| | Feature | Status |
|---|---|---|
| 🍎 | iPhone app on TestFlight with the same automatic detection; it replaced the web version + Shortcuts automations (retired Dec 9, 2026; old web links now forward to the app) | ✅ |
| 🔄 | Over-the-air updates (EAS Update, fingerprint runtime), switched in on the next open without a restart; a **New version ready · Restart** banner when one arrives while the app is open; a **New version available · Update** banner when a new APK / TestFlight build is out | ✅ |
| 🇩🇪 | **German and English**: follows the phone's language, or pick one in Settings. Every text sits in a `strings.ts` per feature with both languages side by side, and TypeScript refuses a missing German text. No translation library | 🧪 being tested |
| 🌗 | Light and dark mode (follows the phone, or pick one in Settings), TUHH-inspired turquoise | ✅ |
| 📳 | Light vibration on taps, a "done" buzz when your status or a group is saved (Android's own touch feedback, so it follows the phone's setting) | ✅ |
| 📝 | In-app beta feedback (radar card + Settings), with your name or anonymously | ✅ |
| 💡 | Three short tips on the radar after joining, plus a "How Campus Radar works" page in Settings | ✅ |
| 🆕 | **What's new** after an update: a few swipeable cards with the newest features (with a "Turn on notifications" button), once per phone and again from Settings → Help & info | ✅ |

## Privacy by design

Location apps are creepy by default. Campus Radar is built so that the server **can't** know
where you are — not just that it promises not to look.

- **No coordinates ever leave the phone.** GPS is only used on the device to answer two
  questions: *"am I on campus?"* and *"which building is closest?"*. The server only receives
  `at_uni` / `not_at_uni` / `hidden`, a building name, and a timestamp.
- **No location history.** Each user has exactly one presence row that is overwritten —
  there is no table that could ever hold a trail of movements.
- **Campus only.** Outside the campus geofence the app knows nothing about where you are.
- **Ghost mode wins.** When hidden, no updates are sent from any code path. The database
  additionally refuses a building for anyone who isn't `at_uni`, so a hidden user can't leak one
  even through a bug.
- **Strangers only ever get numbers and avatars.** Everyone and the campus number include
  people you don't know, but the database hands out only an animal avatar per person and totals,
  never a name, user id or arrival time, and keeps no history of them.
- **Stale data is labelled, not trusted.** An "at uni" older than 12 hours is shown as
  *Unknown* (e.g. the phone died on campus).
- **EU hosting** (Supabase, Frankfurt).

## Architecture

```mermaid
flowchart LR
    subgraph phone["📱 Phone"]
        geo["Geofence + building match<br/>(on-device only)"]
        ui["Who's at uni list"]
    end
    subgraph supabase["☁️ Supabase (EU)"]
        auth["Auth"]
        db[("Postgres<br/>+ row-level security")]
        rt["Realtime"]
    end
    geo -- "status + building<br/>(never coordinates)" --> db
    ui -- "sign in" --> auth
    ui -- "I'm at uni switch" --> db
    db -- "group members' status" --> ui
    db -- "changes" --> rt
    rt -- "live updates<br/>(RLS-checked per friend)" --> ui
```

### Security model

Security lives in the database, not in the app — a modified client can't see more than it's
allowed to.

| Table | Read | Write |
|---|---|---|
| `profiles` | own row + people who share a group + accepted friends | own `display_name` / `arrival_alerts_allowed` / `counted_on_campus` only (`avatar_url` is unused and locked, #296) |
| `storage.objects` in bucket `avatars` (profile photos) | your own photo; your groups' and friends' photos **download only** (no signed links, no listing), not across a block; who has one via `people_photos()` | only your own file `<your id>/photo.jpg`, JPEG ≤ 200 KB |
| `arrival_alerts` / `arrival_alert_blocks` | whom you follow and who follows you / whom you keep out (only you) | only via `set_arrival_alert()` / `set_arrival_block()` |
| `presence` | own row + people who share a group + accepted friends | own `status` / `building` / `note` only, `free_until` only via `set_free()`; timestamps are stamped by a trigger, which also deletes the note and `free_until` outside "at uni" |
| `plans` / `plan_answers` | current plans of your groups (hidden an hour after their time, then deleted by `pg_cron`) | only via `create_plan()` / `answer_plan()` / `delete_plan()` |
| `feedback` | nobody (the maintainer reads it in the dashboard) | only via `send_feedback()`, with your name or anonymously |
| `groups` | groups you're a member of | only via `create_group()` |
| `group_members` | memberships of your groups | only via `create_group()` / `join_group()` |
| `private.friendships` / `private.friend_codes` | nobody directly: your friends, open requests (names only) and own code come through `my_friends()` / `my_friend_requests()` / `my_friend_code()` | only via `send_friend_request(code)` / `answer_friend_request()` / `remove_friend()` / `renew_friend_code()` |
| `private.usage_daily` / `private.last_active` | nobody (the maintainer reads the daily totals in the dashboard) | daily totals only, counted by triggers and an hourly `pg_cron` job; per person just the last day the app was opened (`note_app_open()`) and the last day at uni, overwritten |

- **Two layers:** explicit `GRANT`s decide *which tables* a role can touch at all (signed-out
  users get nothing), row-level security decides *which rows*.
- **Invite and friend codes can't be browsed.** Groups are created and joined only through two
  `SECURITY DEFINER` functions that act strictly for the signed-in caller. Codes are 6 symbols
  from a 31-character alphabet without look-alikes (`0/O`, `1/I/L`) — about 887 million
  combinations, generated with cryptographically secure randomness. Personal friend codes work
  the same way, and wrong codes of both kinds share one limit of 10 an hour.
- **Recursion-safe policies.** "Who's in my groups?" is answered by small helper functions in a
  non-exposed schema, avoiding the classic infinite-recursion trap of self-referencing RLS.
- **Tested from the inside:** policies were verified by impersonating real users in SQL,
  including a signed-in *stranger* account that must see nothing, and an attempt to modify
  another user's status (0 rows changed).

- **Checked on every change:** schema-wide guard tests (RLS everywhere, nothing for signed-out
  users, no column that could hold a position), a lint rule against logging positions, a scan
  that keeps keys and personal emails out of this public repo, and CodeQL code scanning.
- **Tested from the outside:** a CI job attacks a fresh copy of the backend the way someone with
  the APK would (28 attacks, every table and database function, forged logins, stolen reset
  links, code guessing, other people's photos); all must fail.
  Full write-up with evidence and remaining risks: [docs/SECURITY-REPORT.md](docs/SECURITY-REPORT.md).
  Reporting a vulnerability: [SECURITY.md](SECURITY.md).

See [`supabase/migrations/`](supabase/migrations) for the full SQL, commented line by line.

## Tech stack

| Layer | Choice |
|---|---|
| App | [Expo](https://expo.dev) SDK 58 (React Native) · TypeScript (strict) · Expo Router |
| Backend | [Supabase](https://supabase.com): Auth, Postgres with RLS, Realtime |
| Location | `expo-location` + `expo-task-manager` (background geofencing) + `expo-background-task` (re-check) |
| Distribution | EAS Build (APK, iPhone/TestFlight) · EAS Update (`preview` channel for the maintainer, `production` for friends) · GitHub Releases + Pages (download page) · [semantic version numbers](#version-numbers): new install = next minor, over-the-air update = next patch |
| Testing | Jest (`jest-expo`) · pgTAP row-level security tests · attack tests against the local backend · GitHub Actions CI · emulator geofence lab |

## Project structure

```
src/
  app/                 # screens (Expo Router — every file is a route)
    _layout.tsx        # theme + auth + group gate: decides which screens are reachable
    (tabs)/            # Groups · Campus (Events, Mensa) · Radar (round button, home screen) · Wallet · Settings
    welcome.tsx        # first-start intro
    iphone-setup.tsx   # Shortcuts automations (retired web version, local web build only)
  features/
    auth/ groups/ friends/ presence/ account/ settings/
    plans/             # group plans: posting, answers, cards
    campus/            # the campus number on the radar and its Settings switch
    everyone/          # Everyone: avatars of people you don't know, your own avatar
    campus-map/        # the TUHH map: building shapes, zoom and drag maths, numbers per building
    geofence/          # circles, background task, sync with retries, diagnostics log
    building/          # which campus building the phone is in (on the phone only)
    mensa/             # Mensa menu from OpenMensa: reading the feed, which day to show, cache
    events/            # campus events: the list by day, "I'm going", the radar's line about friends going
    wallet/            # library card (typed in, full-screen barcode) and enrollment certificate PDF, phone only
    uni-links/         # Stud.IP, TUNE and SOGo buttons (TUHH's addresses in one file)
    tune-messages/     # your TUNE messages: feed link, RSS reading, background check, notifications (phone only)
    timetable/         # course planner (parked, hidden): TUNE calendar link or .ics file, read and stored on the phone
    status-link/       # iPhone Shortcuts links (retired web version)
    widget/            # Android home-screen widget: what it shows, drawn by expo-widgets (FriendsWidget.tsx)
    notifications/     # push opt-in, token registration, buttons under notifications
    reminders/         # reminders the phone sets for itself (happy hour), no server
    photos/            # profile photos: shrink, strip hidden data, upload; who has one
    pings/             # quick pings (wave, coffee, Mensa, study) to a friend at uni
    safety/            # report a person or a plan, block people
    terms/             # terms of use: asked once, the server notes which version you accepted
    feedback/ onboarding/ updates/
    usage/             # tells the server once a day that the app was opened (usage numbers, no tracking)
    whats-new/         # "What's new" cards after an update (tours.ts: the wording, one tour per update)
  components/ui/       # shared building blocks: text, buttons, cards, chips, sheets, QR codes, barcodes
  theme/               # light/dark colours, appearance setting, avatars
  lib/                 # Supabase client, platform helpers, i18n/ (German and English texts)
supabase/
  migrations/          # schema, RLS policies, triggers, RPC functions
  tests/               # pgTAP row-level security tests
  functions/           # Edge Functions: status links, push sending (_shared/expo-push.ts), plan + arrival + friend request notifications, pings, campus events import (_shared/ics.ts reads calendars)
assets/icon-source/    # app icon as SVG (scripts/render-icons.sh renders the PNGs)
assets/campus-map/     # building pictures for the map (scripts/render-campus-map.mjs draws them)
site/                  # download page, privacy policy (privacy.html, datenschutz.html), terms of use (terms.html, nutzungsbedingungen.html), and app/: forwards old web-version links (GitHub Pages)
docs/                  # spec, architecture, decisions, operations (monitoring, backups, incidents), geofence lab results
```

## Getting started

**Prerequisites:** Node.js 24, a free [Supabase](https://supabase.com) project, and an
Android phone or emulator. Background geofencing needs a development build
(`npx expo run:android`), not Expo Go. A web build runs with `npx expo start --web` for quick
visual checks (no geofencing there; it isn't published).

1. **Install**
   ```bash
   git clone https://github.com/ahmedk282005/uni-radar.git
   cd uni-radar
   npm install
   ```
2. **Database** — with the Supabase CLI: `npm run db:start` for a local stack (Docker), or
   `npx supabase db push` to your own project. Row-level security tests: `npm run test:db`.
3. **Auth** — the local stack has *Confirm email* off (`supabase/config.jsonc`). On a hosted
   project, either turn it off (*Authentication → Sign In / Providers → Email → Confirm email*)
   or keep it on and add `uniradar://confirm-email` and `uniradar://reset-password` (plus
   `http://localhost:8081/…` for the local web build) under *Authentication → URL Configuration → Redirect URLs*. For the branded emails,
   paste `supabase/templates/confirmation.html` and `recovery.html` under *Authentication → Emails*
   (each with its subject from `supabase/config.jsonc`; they are German or English by the account's language).
4. **Environment** — copy `.env.example` to `.env` and fill in your project URL and
   **publishable** key (never the secret key).
5. **Run**
   ```bash
   npx expo start
   ```
   and open it in your development build.
6. **iPhone (optional)** — without an Apple Developer account you can still try the app in the
   iOS Simulator on a Mac with Xcode: `eas build -p ios --profile ios-simulator`, then let EAS
   install it. The `preview` and `production` iOS builds are for TestFlight and need the account;
   `ipad-testing` is an ad hoc build for a few registered test devices.

## Testing

```bash
npx tsc --noEmit   # type-check
npm run lint       # ESLint (Expo's rules)
npm test           # unit tests
npx deno@2 check supabase/functions/*/index.ts   # type-check the Edge Functions (Deno)
node scripts/check-public-repo.js                 # no keys, project address or personal emails in the repo
node scripts/check-uptime.js                      # is the download page / APK / server up? (hourly in CI)
npm run test:db    # database rules (pgTAP), on the local Supabase (npm run db:start)
# Attack tests: real attacks on the local backend through its public API, all must fail (CI job "attacks")
eval "$(npx supabase status -o env | grep -E '^(API_URL|PUBLISHABLE_KEY|MAILPIT_URL)=')" && \
  API_URL=$API_URL PUBLISHABLE_KEY=$PUBLISHABLE_KEY MAILPIT_URL=$MAILPIT_URL node --test scripts/attack-tests/attacks.mjs
```

Pure logic — status display rules (incl. the 12-hour rule), invite codes, input validation,
database-row mapping — is unit-tested and runs in CI on every push. Anything that needs a real
phone gets a written checklist on its issue (`### Test on phone`); the maintainer works through
them in batches on a real phone before an update goes to friends.

## Version numbers

[Semantic versioning](https://semver.org) (`MAJOR.MINOR.PATCH`), one number for Android, the
iPhone app and over-the-air updates:

- **PATCH** (`1.1.0` → `1.1.1`): an over-the-air update. It arrives by itself, no install.
- **MINOR** (`1.1.3` → `1.2.0`): a new native build (new library or permission) that has to be installed.
- **MAJOR** (`1.4.2` → `2.0.0`): a big step, such as leaving the beta.

Every release is tagged `vX.Y.Z` on the commit it came from: merging a new number tags it
automatically (`.github/workflows/tag-release.yml`), and since a tag can exist only once,
parallel releases can't take the same number. The line at the bottom of Settings shows the running
number.

```bash
node scripts/version.js               # current number and newest release
node scripts/version.js bump patch    # next number for an update (minor: for a new build)
node scripts/version.js tag <commit>  # tag a master commit by hand (the workflow normally does it)
```

## Roadmap

| Done | |
|---|---|
| ✅ | Auth, private groups with invite codes, row-level security |
| ✅ | Live "who's at uni" with automatic background geofencing |
| ✅ | Ghost mode, several groups, tutorial, download page |
| ✅ | iPhone app on TestFlight, replacing the web version (retired Dec 9, 2026) |
| ✅ | Redesign: all-groups radar, notes, plans, light/dark mode |
| ✅ | Notifications (milestone 4): plans, "tell me when she arrives", quick pings |
| ✅ | Mensa menu and Wallet tabs, campus number, QR invites, "What's new" cards |
| ✅ | Everyone, the campus map, campus events, Mensa ratings, study spaces (removed again Dec 11), "I'm free", plan invite links |
| ✅ | A calmer radar ("Sonar"), the Campus tab, report and block, terms of use, TUNE messages, profile photos on the radar |
| 🧪 | In testing: friends without a group, which building, happy hour reminders, download your data, German notifications |

Next, as [milestones](https://github.com/ahmedk282005/uni-radar/milestones) with
[issues](https://github.com/ahmedk282005/uni-radar/issues):

| # | Milestone | Goal |
|---|---|---|
| 1 | Beta-ready | Friends install, sign up, recover accounts and send feedback without help |
| 2 | Easy to use | A new friend understands the radar and posts a plan unaided |
| 3 | iPhone app | TestFlight app with automatic detection, replacing the web version |
| 4 | Notifications | Plans, opt-in arrivals and quick pings as push notifications (done) |
| 5 | Campus app | Where on campus, Mensa menu, widgets, more TUHH features |
| 6 | One-to-one friends | Friends outside your groups, and couples without a group of two (done) |
| 7 | Everyone on campus | Everyone at uni as anonymous avatars, and a TUHH map showing how many people are in each building |
| 8 | Official university app | What TUHH, and later other universities, check before adopting it: German and English, privacy policy and impact assessment, accessibility statement, TUHH sign-in, staging and monitoring |
| 9 | Daily campus life | Reasons to open the app every day: campus events from the AStA with "I'm going", Mensa ratings, happy hour, who's free, "Campus right now", a planner (parked), achievements for your own activity (#275) |
| 10 | Public launch | Strangers at TUHH can join safely: Google Play and the App Store, sign-up emails that keep up, backups, an Impressum decision, a launch plan |

## Documentation

| Doc | What's in it |
|---|---|
| [`docs/SPEC.md`](docs/SPEC.md) | What the app does, feature by feature, and the data model |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | How it all fits together: what runs where, what happens when someone arrives |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Why things are the way they are, one dated line per decision |
| [`docs/SECURITY-REPORT.md`](docs/SECURITY-REPORT.md) | Every protection with its evidence, the OWASP checklists, the risks that remain |
| [`docs/OPERATIONS.md`](docs/OPERATIONS.md) | How it's run: monitoring, usage numbers, backups, incidents, keys |
| [`docs/DATA-PROTECTION.md`](docs/DATA-PROTECTION.md) | Draft GDPR record of processing and impact assessment (DPIA), for review |
| [`docs/store-listing.md`](docs/store-listing.md) | Google Play and App Store texts and forms |
| [`docs/geofence-lab.md`](docs/geofence-lab.md) | Emulator test results for detection |

## How this was built

I built Campus Radar step by step with
[Claude Code](https://claude.com/claude-code) as an AI pair programmer: each milestone was
planned first, every new concept explained, and every step verified on a real phone before
moving on. Commits written together are marked with `Co-Authored-By: Claude`.
Since the beta, several Claude threads work in parallel, one issue and one small pull request
each; issues labelled `ready` can be done alone, `needs-owner` wait on me (a phone test, an
account or a decision). [`CLAUDE.md`](CLAUDE.md) contains the project rules the assistant works by.

## License

Campus building outlines in `src/constants/campus-buildings.ts`: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, available under the Open Database License (ODbL).

[MIT](LICENSE)
