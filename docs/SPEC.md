# Uni Radar — MVP Spec

> Working title. Version 0.1 · October 2026 · Owner: Ahmed

## 1. Problem

My friends and I ask each other every day whether we're at uni. It's repetitive, and people often forget to answer. We want to see at a glance who is on the TUHH campus, and roughly where, without anyone having to type anything.

## 2. Goal

A mobile app (iOS + Android) that **automatically** detects when a friend arrives at or leaves the TUHH campus and shows the friend group who is at uni right now and approximately where.

**Success for the MVP:** my friend group (mixed iPhone/Android) uses it for two weeks and stops asking "bist du an der Uni?" in the group chat.

## 3. Non-goals (for the MVP)

- Live map with exact positions
- Location history or statistics
- Public profiles or finding strangers
- Chat (we already have WhatsApp)
- Support for universities other than TUHH

## 4. Users

- A small private friend group (5–20 people), TUHH students
- Mix of iPhone and Android
- Everyone joins voluntarily via an invite code

## 5. MVP features

### F1 — Sign up and join a group
- Sign up with email (magic link or email + password via Supabase Auth)
- Set display name (and optional avatar later)
- Create a group → get a short invite code; or join with a code
- **Done when:** two test accounts are in the same group and see each other

### F2 — Automatic campus detection (core feature)
- On entering the campus geofence → status becomes **"At uni"** with timestamp
- On leaving → status becomes **"Not at uni"**
- Works with the app closed / in the background
- **Done when:** walking onto campus with the app closed updates my status on a friend's phone within ~2 minutes, on both an iPhone and an Android phone

### F3 — Who's at uni (main screen: the radar)
- Everyone from all your groups at once, the answer first: "3 friends at uni". A person in two
  groups is counted once. Chips ("All 3 · Lerngruppe 2 · Mathe II 2") narrow it to one group;
  the app always opens on "All", and there are no chips with only one group.
- "At uni now": latest arrival first, "since 09:12 · group", their note; "Not at uni" as small
  greyed name pills
- Your own status in one line; tapping it opens a sheet with At uni / Not at uni / Ghost mode
  and your note
- **Notes** (≤ 40 characters) only while at uni: deleted on leaving campus or going ghost, and
  hidden after midnight
- **Plans** ("Mensa in 20 min"): posted to one group (picked when posting from "All"), answered
  with "I'm in" / "Not today", gone an hour after their time
- Updates live (Supabase Realtime), pull-to-refresh as fallback
- **Done when:** a status change appears on another device without restarting the app

### F4 — Approximate building
- When a geofence event fires (or the app is opened on campus), take **one** location reading and match it to the nearest TUHH building from a fixed list
- Shown as "near building X"; if accuracy is poor, show only "At uni"
- **Done when:** in a test walk across campus the estimated building is correct most of the time

### F5 — Privacy controls and onboarding
- Onboarding screen that explains *why* the app needs "Always" location permission, before the system dialog appears
- **Ghost mode** toggle: stops sharing immediately and shows me as "Hidden"
- Delete account → removes all my data
- **Done when:** with ghost mode on, friends see "Hidden" and no updates are sent

## 6. Detection design

### Campus geofence
- One or a few circular geofences covering the TUHH buildings in Harburg (main campus around Am Schwarzenberg-Campus, plus outlying buildings if needed)
- **Chosen:** one pair of circles over the main campus, centre 53.4613, 9.9692, radii 300 m and 450 m, based on OpenStreetMap building positions. Adjust after test walks. The buildings on Harburger Schloßstraße (~1 km east) are not covered
- Platform limits: iOS allows max **20** monitored regions per app, Android max **100** geofences — plenty for this

### Avoiding flicker
- GPS near the campus edge can trigger enter/exit repeatedly. Use **hysteresis with two circles**: entering the inner circle means "at uni", and only leaving the outer circle (~150 m larger) means "not at uni". Crossings in the ring between them change nothing
- A ~10-minute exit timer was rejected: a background task only runs briefly after an event, so nothing would be awake to finish the wait
- **Stale status rule:** if a user's status hasn't been refreshed for 12 hours, show "Unknown" instead of "At uni" (e.g. phone died on campus)
- Optional: reset everyone to "Not at uni" at 3:00 at night

### Building estimate
- Store a list of buildings with a centre coordinate each (in the app, not the database)
- Nearest building wins if the reading's accuracy is better than ~50 m; otherwise no building shown
- Coordinates are used **only on the device** to compute the building; only the building name is sent

### Later options (not MVP)
- One-tap manual location ("Library", "Mensa") that clears on leaving campus
- Wi-Fi/eduroam access-point matching (Android only — iOS restricts background Wi-Fi info)

## 7. Privacy principles

1. **Status, not coordinates.** The server only ever stores `at_uni / not_at_uni / hidden`, a building name, and a timestamp
2. **No history.** One row per user with the current state, overwritten on update
3. **Campus-only.** Outside the geofence, the app knows nothing about where you are
4. **Opt-in and visible.** Joining is voluntary; ghost mode is one tap away
5. **Group-only visibility.** Database row-level security ensures only members of your groups can read your status
6. Use Supabase's **EU region** (Frankfurt) — DSGVO-friendly

## 8. Data model (Supabase / Postgres)

| Table | Columns | Notes |
|---|---|---|
| `profiles` | `id` (= auth user id), `display_name`, `avatar_url`, `created_at` | One per user |
| `groups` | `id`, `name`, `invite_code` (unique), `created_by`, `created_at` | |
| `group_members` | `group_id`, `user_id`, `joined_at` | Primary key (group_id, user_id) |
| `presence` | `user_id` (PK), `status` (`at_uni` \| `not_at_uni` \| `hidden`), `building` (nullable), `status_since`, `updated_at`, `note` (nullable, ≤ 40), `note_set_at` | Current state only, no history. `status_since` = when the status began ("at uni since"), `updated_at` = last refresh (12 h rule); both set by a trigger, which also deletes the note outside "at uni" |
| `plans` | `id`, `group_id`, `created_by`, `title` (≤ 40), `starts_at`, `created_at` | Visible to the group until an hour after `starts_at`, then deleted (`pg_cron`, every 15 min) |
| `plan_answers` | `plan_id`, `user_id`, `answer` (`in` \| `out`), `answered_at` | Written only through `answer_plan()` |

**Row-level security (required on every table):**
- A user can read `presence` rows only of users who share a group with them
- A user can write only their own `presence` row
- Group invite codes can be looked up only to join

## 9. Tech stack

| Part | Choice | Why |
|---|---|---|
| App | **Expo (React Native) + TypeScript** | One codebase for iOS and Android, big ecosystem, beginner-friendly |
| Navigation | Expo Router | File-based routing, Expo default |
| Location | `expo-location` + `expo-task-manager` | Geofencing with background tasks |
| Backend | **Supabase** (Auth, Postgres, Realtime), EU region | Login, database and live updates without writing a server |
| Builds | EAS Build (development builds) | Background location does **not** work in Expo Go |
| Distribution | iOS: TestFlight (Apple Developer account, 99 USD/yr) · Android: internal testing track or APK | Getting the app onto friends' phones |

## 10. Screens

1. **Welcome / sign in**
2. **Location permission explainer** → system permission dialogs
3. **Join or create group** (invite code)
4. **Who's at uni** — main list (default screen)
5. **Settings** — ghost mode, display name, leave group, delete account

## 11. Platform notes

- **iOS:** needs "Always" location permission and `UIBackgroundModes: location`; Apple reviews the reason text carefully, so the explanation must be clear and honest
- **Android:** needs `ACCESS_FINE_LOCATION` and `ACCESS_BACKGROUND_LOCATION` (requested in a separate step on Android 10+); some manufacturers (Samsung, Xiaomi, Huawei) aggressively kill background apps — onboarding may need a hint to disable battery optimisation for the app
- **Testing:** simulators can fake locations, but real behaviour must be tested on real phones, on campus, with the app closed

## 12. Milestones

| # | Milestone | Learning focus |
|---|---|---|
| 0 | TypeScript basics (a few evenings) | Types, functions, objects, `async/await` |
| 1 | Expo app running on my phone with a "Hello" screen | Project setup, running on device |
| 2 | "Who's at uni" list with **fake** data | React components, lists, state |
| 3 | Supabase login + groups + invite codes | Auth, database, RLS |
| 4 | **Manual** at-uni toggle that updates friends live | Realtime — proves the backend before location work |
| 5 | Automatic geofencing (the manual switch stays as a fallback) | Permissions, background tasks, development builds |
| 6 | Building estimate + ghost mode | Geometry, privacy features |
| 6b | Redesign: all-groups radar, notes, plans, dark mode (section 15) | Design system |
| 6c | In-app tutorial on how to use the app (coach marks) | Onboarding |
| 7 | Beta with friends (TestFlight + Android) | Distribution, real-world bugs |
| 8 | Push notifications: waves/"Coffee?" pings, opt-in "tell me when X arrives", quick plans (section 15, ideas 8–10) | Notifications, server-side triggers |

## 13. Open questions

- Exact geofence centres and radii for TUHH (and do outlying buildings matter?)
- Should "arrived at uni" trigger a push notification to friends? (v2 — could be annoying; maybe per-friend opt-in)
- App name
- **Where on campus? (discuss before building the building estimate)** Options raised 2026-12-04:
  rough area only (north / south side of campus); nearest building computed on the phone (only
  the building letter is sent); or opt-in precise sharing while on campus ("share my spot with
  my group while I'm here", ends on leaving). Each needs a decision on accuracy vs. the
  "no coordinates on the server" rule. Not decided — ask the maintainer.

## 14. Ideas for v2

- Push notifications ("Lena just arrived")
- One-tap manual location (Library / Mensa / Lernraum)
- "Heading to Mensa at 12:30 — who's in?" quick plans
- Home-screen widget showing who's at uni
- Timetable-based hints ("usually at uni on Tuesdays")

## 15. UI direction and ideas (2026-12-04)

> **Built in 6b (2026-12-04):** direction "Clear" from the mock-ups — radar headline with a
> calm pulse, all-groups view with filter chips, initials avatars, status line + sheet, notes,
> plans, light/dark mode. Colours: TUHH-inspired turquoise (#00C1D4) as accent only, dark teal
> (#005E73) for text and buttons in light mode, mint (#5AFFC5) for "here" in dark mode; system
> fonts and no logo, so it never looks official. Still open from this list: "Me" tab, groups as
> cards with avatar stacks, haptics, the coach-mark tutorial (6c), a real app icon.

All agreed to be built, each at the right time. The guiding question: **"Who's here right now,
and should I go find them?"** answered within a second of opening the app.

**Milestone 6b (UI redesign + tutorial)**

1. **Radar headline:** "3 friends at uni" + avatar row on top; "At uni now" first, "Not at uni"
   collapsed and greyed. *Why:* people open the app for exactly that question.
2. **Initials avatars in personal colours** (optional emoji avatar). *Why:* recognisable at a
   glance, no photo uploads, no privacy risk.
3. **Your own status as a hero card** ("You're at uni since 9:12 · automatic") with the 👻 ghost
   button right there, plus a "what friends see" preview. *Why:* transparency builds the trust
   that keeps location on.
4. **No fake radar dots** (we don't know positions): a calm pulse in the header when friends are
   on campus; later a mini campus map with counts per building ("2 near H"). *Why:* honest
   design matches the privacy promise.
5. **"Me" tab instead of "Settings"**: status, ghost mode, what friends see, "How Uni Radar works".
6. **Groups as cards** with avatar stacks and "2 here now"; ready-made share message for invites;
   in-person QR invite (new dependency: ask first).
7. **Design system:** one fresh accent colour + a clear "on campus" green, dark mode, consistent
   spacing and rounded cards, haptics (new dependency: ask first), smooth list animations
   (reanimated, installed), friendly empty states ("Nobody's here yet. Be the first ☕"), a real
   app icon. No TUHH logo or colours, so it never looks official.
8. **Tutorial on how to use the app:** coach marks on the real screen right after joining the
   first group ("This is you, tap to change" → "Green = on campus" → "👻 hides you"), plus a
   re-readable "How Uni Radar works" page in the Me tab. *Why:* slides get skipped; learning in
   context sticks.
   Process: clickable mock-up with 2–3 visual directions → pick one → build (JS-only, so it
   reaches phones as an over-the-air update).

**Later**

9. **Status note** ("Library until 4, come by"), cleared automatically on leaving. *Why:* presence
   says *that* someone is there, a note says *whether to join*.
10. **Push notifications (milestone 8):** "Wave"/"Coffee?" pings to friends on campus, opt-in
    "tell me when Lena arrives" (per friend, only if that friend allows it), quick plans
    ("Mensa at 12:30, who's in?").
11. **Today's Mensa menu on the radar** (campus-app direction; needs a data source).
12. From section 14: one-tap manual location, home-screen widget, timetable-based hints.
