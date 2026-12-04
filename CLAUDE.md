# CLAUDE.md — Uni Radar

Instructions for Claude when working in this repository. Read this first in every session.

## What this project is

A mobile app (iOS + Android) for a private friend group at TUHH (Technische Universität Hamburg). It automatically detects when a friend is on campus using geofencing and shows the group who is at uni right now and approximately which building they're near. Full spec: `docs/SPEC.md`.

## How to work in this repo

The goal is to finish and ship the app (since 2026-12 this is no longer a learning project).

- **Build, don't teach.** Keep summaries short: what changed, test results, and how to test it on the phone when that's needed. No concept explanations or learning exercises.
- **Small steps.** One feature or fix per commit. Each step should leave the app in a working state.
- **Keep `README.md` current without being asked.** The repo is public (CV showcase): whenever a change affects features, the roadmap/milestones, setup commands, project structure or the download link, update the README in the same commit (or the same push).
- **Ask before adding dependencies**, and before anything that deletes or overwrites real data.
- **Prefer simple over clever.** Readable, easy-to-follow code beats a shorter or more "advanced" solution.
- If a product decision is unclear or the spec doesn't cover it, ask instead of guessing.
- The app is meant to grow into a full TUHH campus app (student ID, calendar, exams, news, committees). The social radar is the main feature for now; keep features in self-contained folders so new ones slot in.

## Tech stack

- **Expo (React Native) + TypeScript** (strict mode)
- **Expo Router** for navigation (file-based, in `app/`)
- **expo-location + expo-task-manager** for geofencing in the background
- **Supabase** (Auth, Postgres, Realtime) — EU region
- **EAS Build** for development builds (background location does NOT work in Expo Go)

## Commands

> Keep this section in sync with reality. Expo SDK 58.

```bash
npm install                          # install dependencies
npx expo install <package>           # add a package (picks SDK-compatible versions; use instead of npm install <pkg>)
npx expo start                       # start the dev server (scan QR code with Expo Go)
npx expo run:android                 # build & run a dev build on Android (device/emulator)
npx expo run:ios                     # build & run a dev build on iOS (macOS only)
npx eas-cli@latest build --profile development   # cloud development build
npx eas-cli@latest build --platform android --profile preview   # cloud release APK (JS inside, no Metro; env vars from EAS "preview")
npx expo export:embed --platform android --dev false --bundle-output <tmp>/index.android.bundle --assets-dest <tmp>/assets   # check locally that a release bundle builds
npx tsc --noEmit                     # type-check
npx expo lint                        # lint (not set up yet — first run installs ESLint, ask first)
npm test                             # run unit tests once (Jest + jest-expo; files named *.test.ts)
npm test -- --watch                  # re-run tests on every save
npm run db:start                     # local Supabase in Docker (colima start first); applies all migrations
npm run test:db                      # row-level security tests (pgTAP, supabase/tests/*.test.sql) on the local database
npx supabase db query "<sql>"        # run SQL on the local database
npx supabase db query --remote=<ref> --read-only "<sql>"   # read the live database (ref = subdomain of EXPO_PUBLIC_SUPABASE_URL)
npx supabase db push --remote=<ref> --dry-run              # show which migrations the live project is missing; drop --dry-run to apply
bash scripts/build-web.sh             # web version (iPhones) into site/app; CI publishes it to GitHub Pages /uni-radar/app
npx supabase functions deploy status-link --remote=<ref>   # deploy the Shortcuts link function (verify_jwt off via config.jsonc)
npx eas-cli@latest update --channel preview --environment preview --platform android -m "<what changed>"   # ship JS-only changes to installed preview builds (no reinstall)
bash scripts/release-android.sh <apk> "<notes>"            # publish an APK as the newest GitHub release (the download page serves it; docs/nfc-sticker.md)
bash scripts/geofence-lab/walk.sh out|in|at <m>            # simulated campus walks on the emulator (see scripts/geofence-lab/README.md)
```

Emulator test builds: add `-PreactNativeArchitectures=arm64-v8a` to gradle (the emulator is ARM64; all four architectures take ~4× as long). Builds for phones keep the default.

## Project structure (planned)

```
index.ts                # app entry file: defines background tasks, then starts Expo Router
src/
  app/                  # screens only (Expo Router) — every file here is a route
    _layout.tsx         # root stack: SessionProvider + MyGroupsProvider + Stack.Protected
    (tabs)/             # signed in + in a group: one tab per main feature
      index.tsx         # Radar: who's at uni in the selected group
      groups.tsx        # your groups, join/create more
      settings.tsx      # ghost mode, detection, name, sign out, delete account
    group/[id].tsx      # one group: invite code, rename, leave
    group-setup.tsx     # create or join a first group (signed in, no group yet)
    welcome.tsx         # three intro pages on first start (signed out, intro not seen yet)
    sign-in.tsx         # sign in / create account (signed out, after the intro)
    location-permission.tsx  # explains the location permission before the system dialogs
    detection-log.tsx   # automatic detection's diagnostics log
    iphone-setup.tsx    # web version: set up the Shortcuts automations (status links)
  lib/supabase.ts       # Supabase client (one place only)
  lib/platform.ts       # IS_WEB; lib/dialogs.ts confirm/message on phone + web; lib/install-local-storage(.web).ts
  features/
    auth/               # sign-up/in/out, session context, input validation
    presence/           # status types, fetching, realtime, radar view (all groups), notes, status sheet
    geofence/           # geofence setup, background task, building matching
    groups/             # create/join group, invite codes, group filter chips
    plans/              # group plans: API, display rules, cards, posting sheet
    onboarding/         # first-start intro: pages + "intro seen" flag
    updates/            # over-the-air updates (expo-updates) + version row
    status-link/        # iPhone (web) automatic status via Shortcuts: links, setup card
    account/            # display name, sign out, delete account
    settings/           # settings-screen pieces that combine features (ghost mode switch)
  constants/campus.ts   # geofence regions + building coordinates
  components/ui/        # shared building blocks (AppText, Button, Card, Chip, Sheet, TextField, …)
  theme/                # colours (light/dark), ThemeProvider + useTheme, appearance setting, avatars
supabase/migrations/    # SQL migrations incl. RLS policies
supabase/functions/     # Edge Functions (Deno; excluded from the app's tsconfig)
site/index.html         # download page (GitHub Pages, the NFC sticker's link)
docs/SPEC.md
```

## Conventions

- TypeScript strict; avoid `any`. Define shared types (e.g. `PresenceStatus`) once in the relevant feature folder.
- Function components and hooks only.
- File names: `kebab-case.ts`; components: `PascalCase.tsx`.
- Keep Supabase calls inside `src/features/*` — not directly in screens.
- Handle loading and error states on every screen that fetches data.
- Comments explain *why*, not *what*.

## Privacy rules — never break these

1. **Never send or store raw coordinates on the server.** Coordinates are used only on the device to decide "on campus?" and "nearest building". The server only gets `status`, `building`, `updated_at`.
2. **No location history.** `presence` has one row per user, overwritten on update. Don't add history tables or logs of positions.
3. **Never log coordinates** (no `console.log` of locations, not even in debug code that gets committed).
4. **Ghost mode wins.** If ghost mode is on, no presence updates are sent, from any code path, including background tasks.
5. Location is only evaluated for campus geofences — nothing else.

## Security rules

- **Every Supabase table has row-level security (RLS) enabled.** Users read presence only of people who share a group; users write only their own row. When adding a table, add its RLS policies in the same migration.
- Only the Supabase **publishable key** (`sb_publishable_…`, successor of the anon key) goes in the app (via `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env`; see `.env.example`). The **secret key** (`sb_secret_…`, formerly service role key) and the database password **never** go in the app or in Git.
- `.env` is in `.gitignore`. Never commit secrets.

## Location / geofencing notes

- iOS: max 20 monitored regions per app; Android: max 100 geofences.
- Background location requires: iOS "Always" permission + `UIBackgroundModes: location`; Android `ACCESS_BACKGROUND_LOCATION` requested separately after foreground permission.
- Use two circles to avoid flicker at the campus edge: entering the inner one means at uni, leaving the outer one (~150 m larger) means not at uni.
- Let every geofence report both entering and leaving, even if only one matters: an outer circle that only reported leaving never did so in the campus tests.
- Installing an app update (and rebooting) registers the circles again, which immediately reports where the phone is. Keep that in mind when reading test results right after an install.
- Define background tasks in a file imported from the app's entry file, not from a screen: with the app closed, Android starts the JS without rendering any screen.
- Android: start, stop and "has started" geofencing calls all throw without "Allow all the time", which can be taken back at any time. Check the permission first.
- Registering a geofence immediately reports enter or exit for the current position, so only start it if it isn't running (otherwise every app start overwrites the status). expo-task-manager registers it again after a reboot.
- Status older than 12 h is shown as "Unknown".
- Android keeps registered circles (with their old settings) until the app registers them again; "Force stop" removes them until the app is opened. The app re-registers on open and in the background re-check, so a changed `campus.ts` reaches phones without turning detection off and on.
- Release builds shrink Java code (R8): check a release build starts after adding a native library (`plugins/with-work-manager-keep-rules.js` exists because of this).
- Test with simulated locations first, then always confirm on **real devices on campus with the app closed**.

## Testing

- Unit-test pure logic (building matching, hysteresis, status display rules) — these must not depend on real GPS.
- Before saying a feature is done: type-check passes, tests pass, and tell me exactly how to test it manually on my phone.

## Git

- Small commits, one feature/fix each, clear messages (e.g. `feat: add ghost mode toggle`).
- Work on a branch for anything bigger than a small fix.

## Decisions log

Add a line whenever we decide something important.

- 2026-10 — Expo + TypeScript + Supabase chosen (cross-platform, beginner-friendly, EU hosting).
- 2026-10 — Privacy model: status + building only, no coordinates on server, no history.
- 2026-10 — Manual at-uni toggle built before geofencing (milestone 4) to prove the backend first.
- 2026-10 — Follow Expo SDK 58's default layout: screens in `src/app/`, all other code in `src/`.
- 2026-10 — ESLint not installed yet; `npx expo lint` installs it on first run, so decide before using it.
- 2026-10 — Supabase project in Central EU (Frankfurt, `eu-central-1`); app uses the publishable key, not the legacy anon key.
- 2026-10 — Sign-in with email + password (magic links need deep links, fiddly in Expo Go).
- 2026-10 — "Confirm email" off during development (built-in mailer's low rate limit); turn on + custom SMTP before the beta (milestone 7).
- 2026-10 — Auth session stored via `expo-sqlite` localStorage (Expo's guide), not encrypted; revisit encrypted storage later if needed.
- 2026-10 — Data model allows several groups per user; the app shows only the first group for now. (2026-12: the app now uses all of them.)
- 2026-10 — Migrations were applied by hand in the Supabase SQL editor at first.
- 2026-12 — Supabase CLI adopted (pinned dev dependency, `supabase/config.jsonc`, local stack in Docker). The three hand-applied migrations were checked against the live schema (identical) and marked applied with `migration repair`. New migrations: `npx supabase migration new <name>`, test locally (`npm run test:db`), then `db push --remote`. The CLI login works without the database password. `supabase/migrations/` stays the record of what's live.
- 2026-10 — New Supabase projects don't expose tables/functions to the Data API automatically: every migration grants access explicitly (nothing for `anon`).
- 2026-10 — RLS is tested by impersonating users (`set_config('request.jwt.claims', …)` + `set local role authenticated`), plus a stranger account that must see nothing. Since 2026-12 these are automated pgTAP tests in `supabase/tests/`, run in CI on a fresh database.
- 2026-10 — `presence.status_since` (when the status began → "at uni since") is separate from `updated_at` (last refresh → 12 h rule); a trigger stamps both. Resolves the SPEC open question.
- 2026-10 — Live updates use Realtime Postgres Changes on `presence`, UPDATE events only (Postgres can't apply RLS to DELETEs). The list reloads on each event and when the app returns to the foreground.
- 2026-10 — `setMyStatus` never touches a `hidden` row, so the toggle and (later) the background geofence can't undo ghost mode; leaving ghost mode gets its own function in milestone 6.
- 2026-10 — `preview` EAS profile = release APK for testing with the app closed (a dev build loads its JS from Metro). Cloud builds don't get `.env`, so `EXPO_PUBLIC_SUPABASE_*` live in the EAS "preview" environment as sensitive variables.
- 2026-10 — `web.output` is `single`, not the template's `server`: `server` turns on API routes, which makes every native release build also bundle a server and run our screens in Node (no `localStorage` there → build fails). Web isn't a target.
- 2026-11 — Flicker at the campus edge is handled with two circles (spatial hysteresis), not a 10-minute exit timer: a background task only runs briefly after an event, so it can't wait.
- 2026-11 — No foreground service (and no permanent notification) for geofencing. A throwaway test on the maintainer's Android phone (branch `spike-geofence`, not merged) got events with the app open, in the background and swiped away, and after a reboot; events after a reboot without opening the app are likely but not fully proven, so re-check that on campus. Re-check on friends' phones in the beta, since some brands close background apps more aggressively.
- 2026-11 — One pair of circles over the main campus (300 m and 450 m), with the buildings on Harburger Schloßstraße left out. Known limits to check in the campus test: homes inside the circles count as at uni, someone going straight home to a place in the ring stays at uni, and passing through can briefly show at uni.
- 2026-11 — Automatic detection is off until someone turns it on, with its row on the main screen until a settings screen exists (milestone 6). The registered task is what remembers the choice, so there's no separate setting. Signing out stops it. The manual switch stays as a fallback, and the next arrival or departure overrides it.
- 2026-11 — The Automatic detection row shows the last geofence event ("Left campus at 17:42 · saved"), stored on the phone only: one event, overwritten each time, no position, cleared on sign-out. Added after a failed "leaving" test on campus to see whether Android reported the event and what happened to it.
- 2026-11 — Both campus circles report entering and leaving again. With "leaving" only on the outer circle, two campus walks never produced it, while re-registering the circles reported "outside" at once; the circles that reported both events (the throwaway test) did report leaving. Likely cause, not proven: Android only noticing someone leave a circle it watched them enter. The two extra events per trip change nothing and aren't shown as the last event.
- 2026-11 — The explanation screen and the permission checks only cover Android for now; the iPhone wording ("Always") and its reduced-accuracy check come with iOS testing in milestone 7.
- 2026-12 — Detection redesign after the failed "leaving" tests. The phone keeps a record of the last campus report and the last saved status and syncs them, retrying until saved (offline, timeouts, ghost mode). The circles are registered again on app open (at most every 2 min) and by a background re-check (expo-background-task, every 15 min or later): registering reports the current position, which catches missed events without the app ever reading a position. "At uni" is refreshed at most hourly while still on campus. A diagnostics log (no positions, phone only) replaces the single last event; remove or hide it before the beta.
- 2026-12 — Emulator geofence lab (`scripts/geofence-lab`, results in `docs/geofence-lab.md`) reproduced the old bug (exit-only circle never reports leaving) and confirmed arrival/departure with the app killed, in Doze, offline and after a reboot. Lab-only release builds use `UNI_RADAR_LAB=1` (cleartext HTTP to the local Supabase, `app.config.ts`).
- 2026-12 — Offline with an expired login the app stays signed in (`readStoredSession`) instead of showing the sign-in screen; supabase-js restores the session once online.
- 2026-12 — First testers: Android friends, invited with an NFC sticker that opens a download page (APK, e.g. GitHub Releases "latest" link, so the sticker never needs rewriting). iPhone friends (the majority) follow with TestFlight in milestone 7. The sticker only installs the app; the group invite code is entered in a short tutorial (a lost sticker can't add strangers to a group).
- 2026-12 — Ghost mode = `presence.status = 'hidden'` on the server plus a flag on the phone that the background sync checks, so nothing is sent while hidden. Campus reports are still recorded on the phone; turning ghost mode off shows the last detected status at once (or "not at uni" without detection). The flag follows the server whenever the app loads the group or settings.
- 2026-12 — Settings (header link on the main screen) holds ghost mode, automatic detection, name, sign out, delete account. Only for group members: when a guard turns false, Expo Router falls back to the allowed screen with the *shortest name*, so a group-less "settings" would beat "group-setup". The group setup screen has its own sign out and delete account.
- 2026-12 — `join_group` returns no row for a wrong code (not NULL: the Data API turns NULL into an all-null group) and refuses after 10 wrong codes in an hour.
- 2026-12 — Several groups: tabs Radar / Groups / Settings (expo-router `Tabs`, icons from expo-symbols). The radar shows one group at a time with a switcher; the choice is remembered on the phone per user. Any member may rename a group or renew its code; the last member to leave deletes it. New campus features get their own tab.
- 2026-12 — Tutorial: three intro pages on first start (what it does, privacy, automatic detection), then account and group code (existing screens). The "intro seen" flag stays on the phone after sign-out. The radar shows a card to turn on detection ("Not now" hides it for good, Settings still has it) and a "paused" card when the permission or location is gone. Welcome and sign-in have mutually exclusive guards, so the router's shortest-name fallback never has to choose between them.
- 2026-12 — Download page: static `site/index.html` on GitHub Pages (only `site/` is published, by `.github/workflows/pages.yml` on pushes to master). Its button links to `releases/latest/download/uni-radar.apk`, so a new release reaches every sticker without changes. The page uses its own radar mark: the app icon is still Expo's template icon and needs replacing before the beta.
- 2026-12 — Over-the-air updates (expo-updates, EAS Update, channel `preview`). Runtime version policy `fingerprint`, not `appVersion`: any native change (new library, permission, plugin, `app.json` native setting) gives a new runtime, and old builds simply don't get updates meant for the new one. So: JS-only change → `eas update`; native change → new EAS build + `release-android.sh`. Besides expo-updates' check at app start, the app checks when it returns after ≥ 5 min away (at most every 30 min) and reloads at once; shorter trips (permission dialogs, phone settings) never restart it. Settings shows the running version. Lab builds have updates off.
- 2026-12 — iPhones before the iOS app: the same Expo code exported for the web (GitHub Pages, `/uni-radar/app`, add to home screen) plus Apple Shortcuts "Arrive"/"Leave" automations that open a personal **status link** (`status-link` Edge Function → `set_status_with_token`). The link holds a 256-bit token, only its SHA-256 hash is stored, it can only set `at_uni`/`not_at_uni`, ghost mode wins, and a new link revokes the old one. GET with the token in the URL so the automation is one "Get Contents of URL" action; the cost is that the link must be kept private (shown as "works like a password"). On the web: browser localStorage instead of expo-sqlite (no WebAssembly/isolation headers on Pages), Material icons via SymbolView's `web` name, `window.confirm` instead of Alert, a 520 px column, no geofencing code paths. The publishable key/URL for the web build are GitHub Actions variables. Shortcuts' exact iOS menu wording is untested (no iPhone here); check with the first iPhone friend.
- 2026-12 — The native fingerprint (which builds an over-the-air update reaches) also hashes the **root `.gitignore`**, `app.json`/`app.config.ts` output, `package.json` scripts, plugins and icons. Changing any of them means a new build before updates reach phones again. Check with `npx expo-updates fingerprint:generate --platform android` before `eas update` and compare it with the installed build's.
- 2026-12 — Redesign (milestone 6b), direction "Clear" from the mock-ups. Colours in `src/theme/colors.ts` only (no hex values in screens): TUHH-inspired turquoise as accent, dark teal for text/buttons in light mode, mint for "here" in dark mode; system fonts, no TUHH logo. Light/dark follows the phone unless picked in Settings (stored on the phone). Shared building blocks in `src/components/ui/`.
- 2026-12 — The radar shows all groups at once ("All" first, always on app start, a person in several groups counted once); chips with per-group counts filter it, hidden with one group. Replaces the selected-group switcher.
- 2026-12 — Notes: `presence.note` (≤ 40), only while at uni: the trigger deletes it on any other status (so ghost mode clears it too), the app hides notes from before today. Plans: `plans` + `plan_answers`, one group per plan (names never cross groups), written only through SQL functions, hidden by RLS an hour after their time and deleted by a `pg_cron` job every 15 min. Realtime: INSERT on plans, INSERT/UPDATE on answers (no DELETE events, as for presence).
