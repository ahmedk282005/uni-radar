---
paths:
  - "src/features/geofence/**"
  - "src/constants/campus.ts"
  - "index.ts"
  - "app.json"
  - "app.config.ts"
  - "scripts/geofence-lab/**"
---

# Geofencing and background detection

Lab results: `docs/geofence-lab.md`. Background in `docs/DECISIONS.md` (2026-11 / 2026-12).

- Two circles against flicker: entering the inner one (300 m) = at uni, leaving the outer one
  (450 m) = not at uni. Every circle reports both entering and leaving: an exit-only circle never
  reported leaving in campus tests.
- Registering a geofence immediately reports the current position. Only start it if it isn't
  running (otherwise every app start overwrites the status). The app re-registers on open (max
  every 2 min) and in the background re-check (expo-background-task, ≥ 15 min), so changes to
  `campus.ts` reach phones without toggling detection. Installing an update or rebooting also
  re-registers: keep that in mind when reading test results right after an install.
- Define background tasks in a file imported from `index.ts`, never from a screen: with the app
  closed, Android starts the JS without rendering any screen.
- Android: start/stop/"has started" calls throw without "Allow all the time" (which can be taken
  back any time) — check the permission first. Background permission is requested separately
  after foreground. iOS: "Always" + `UIBackgroundModes: location`, max 20 regions.
- Status older than 12 h shows as "Unknown". The sync retries until saved and skips hidden rows.
- Release builds shrink Java code (R8): after adding a native library, check a release build
  starts (`plugins/with-work-manager-keep-rules.js` exists because of this).
- Test with simulated locations first (`bash scripts/geofence-lab/walk.sh out|in|at <m>` on the
  emulator, lab builds use `UNI_RADAR_LAB=1`), then always on real devices on campus with the
  app closed. Lab work only on the emulator and the local Supabase, never the maintainer's phone
  unless asked.
- The detection log (times + events, no positions) is hidden from testers: long-press
  Settings → About → Version on Android to open it.
- Building (#27, `src/features/building/`): opt-in, one reading after each detection sync while
  the circles say "on campus"; the position stays in memory, only the letter is sent or logged.
  Outlines in `src/constants/campus-buildings.ts` (OpenStreetMap, ODbL: keep the credit).
  Test on campus with the "Which building am I in?" button on the detection log screen.
