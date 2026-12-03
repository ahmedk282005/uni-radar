# Geofence lab results (2026-12-03)

Android emulator (API 37, Google Play) + local Supabase, simulated walks east of the campus centre
with `scripts/geofence-lab` (how to run them: its README). Detection on, user "Alice" in a group.
"Saved" = the presence row in the database changed. Times are from one run each.

## Results

| # | Scenario | Build | Result |
|---|---|---|---|
| 1 | Arrive, app in background | dev | saved "at uni" within seconds of crossing the inner circle |
| 2 | Leave, app process killed (`am kill`) | dev | inner "outside" at ~300 m, outer "outside" at ~450 m, saved within 1 s |
| 3 | **Old circle setup** (inner: enter only, outer: exit only), leave with app killed | dev | **no event at all** while walking out to 1.5 km. Saved "not at uni" only 5 min later, when the background re-check registered the circles again |
| 4 | Old setup still registered after an update | dev | yes: Android keeps the stored circles until the app registers them again; opening the app now does that (after 2 min at most since the last time) |
| 5 | "Force stop" in settings | dev | removes the circles; opening the app registers them again |
| 6 | Leave offline, app killed | release | both events recorded, "Not saved: no answer from the server (offline?). Will retry." Each background run ended after ~7 s (6 s timeout) |
| 7 | Open the app offline with an expired login | release | stays signed in, shows "Couldn't load your group…". **Before the fix:** showed the sign-in screen |
| 8 | Back online, app opened | release | pending "not at uni" saved straight away |
| 9 | Back online, app already open | release | **before the fix:** nothing until the next app open. **After:** saved 4 s after reconnecting |
| 10 | Arrive in Doze (`deviceidle force-idle`), app killed | release | saved ~30 s after crossing the inner circle |
| 11 | Leave in Doze, app killed | release | saved ~20 s after crossing the outer circle |
| 12 | Reboot, app never opened, then leave | release | circles registered again at boot, saved "not at uni" ~1 min into the walk |
| 13 | Background re-check (WorkManager) | dev + release | ran on its own (e.g. 02:29, 09:24); refreshed "at uni" after 1 h, re-registered the circles |

## What this changed

- **The phone's "leaving" bug is reproduced (3) and fixed.** A circle that only reports leaving
  never reported it when the phone hadn't been seen entering it. Both circles report both
  directions (40fd2cb), and re-registering on app open and in the background repairs phones
  that still run an old setup.
- **Release builds crashed on start** once expo-background-task was added: R8 removed the
  constructor WorkManager needs. Fixed with `plugins/with-work-manager-keep-rules.js`. Every
  cloud build would have hit this.
- **Offline start signed people out (7):** supabase-js reports "no session" when the token
  expired and the server can't be reached, although the login is still stored. The app now
  stays signed in meanwhile (`readStoredSession`).
- **Hanging requests (6):** the sign-in check and the save now give up after 6 s, so a background
  run always has time to record "Will retry".
- **Retry when back online (9):** a refreshed login triggers the retry.

## Real phone: campus walk (2026-12-03, Samsung S26 Ultra, preview build)

Left campus with friends at 20:47 (their watch), app closed, phone locked.

- 20:33: save failed twice (no answer from the server), kept for retry.
- 20:37: background run: both circles "inside", saved "still at uni" (the retry worked).
- 20:38: background re-check: both circles "inside".
- **20:47: both circles reported "outside" together, saved "not at uni" at 20:47:12.** No
  separate earlier event for the inner circle: Android delivered both at once.

First real "leaving" detected on the phone, within seconds of the actual departure.

## Not covered here (check on real phones)

- Samsung's own battery management: fine on the maintainer's S26 Ultra (walk above); check
  friends' phones of other brands in the beta.
- Real GPS/Wi-Fi positioning at the campus edge: the emulator's positions are exact.
- iPhone (milestone 7).
