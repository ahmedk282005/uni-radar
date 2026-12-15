# Geofence lab (Android emulator + local Supabase)

Reproduces arriving at and leaving campus without walking there. Only for the emulator and the
local database: nothing here touches a real phone or the live project. Results: `docs/geofence-lab.md`.

## Setup (once per session)

```bash
colima start && npm run db:start            # local Supabase in Docker
bash scripts/geofence-lab/create-users.sh   # Alice + Bob (password labpassword123)
```

Start an emulator with Google Play (e.g. "Medium Phone", API 37). The scripts use
`emulator-5554`; set `LAB_SERIAL` for another one.

**Keep GPS active.** The emulator has no network location, so Play Services only sees new
positions while some app asks for GPS. Start Google Maps navigation once and leave it running
(accept its prompts, allow its notification so it keeps running in the background):

```bash
adb -s emulator-5554 shell am start -a android.intent.action.VIEW -d "google.navigation:q=53.5530,10.0069&mode=w"
```

**Allow local network access.** On API 37 a dev build asks for "nearby devices" when it opens. Declining it
blocks every request to the Mac without an error (sign-in just spins). Fix:
`adb -s emulator-5554 shell pm grant io.github.ahmedk282005.uniradar android.permission.ACCESS_LOCAL_NETWORK`.
`pm clear` resets it.

## Builds

- **Dev build** (`npx expo run:android` with `source scripts/geofence-lab/env.sh` first): fine
  for walks with the app open or in the background. Not for offline tests: with no network it
  can't load its JS from Metro, so background events go nowhere.
- **Lab release build** (JS inside, talks plain HTTP to the Mac):
  ```bash
  bash -c 'source scripts/geofence-lab/env.sh; UNI_RADAR_LAB=1 npx expo prebuild --platform android --no-install && cd android && ./gradlew assembleRelease'
  adb -s emulator-5554 install -r android/app/build/outputs/apk/release/app-release.apk
  ```
  `UNI_RADAR_LAB=1` turns on cleartext HTTP (see `app.config.ts`). Run `npx expo prebuild`
  again without it before building anything for a real phone.

## Scripts

| Script | Does |
|---|---|
| `walk.sh out [s]` / `walk.sh in [s]` | 50 m steps from the centre to 1.5 km east, or back (`s` seconds per step) |
| `walk.sh at <m>` | jump to a point `m` metres east of the centre |
| `status.sh` | presence rows of the lab users + whether the app process runs |
| `ui.py dump` / `ui.py tap <text>` / `ui.py type <text>` | read and drive the emulator screen |

Watch the app: `adb -s emulator-5554 logcat -v time -s ReactNativeJS TaskService | grep -E "detection|TaskService"`
(dev and lab builds print every detection log entry as `[detection] …`).

## Useful commands

```bash
adb shell am kill <app id>                                  # end the process like Android does (keeps the circles)
adb shell am force-stop <app id>                            # "Force stop" in settings: removes the circles until the app is opened
adb shell dumpsys deviceidle force-idle                     # Doze now (unforce + reset afterwards)
adb shell am set-standby-bucket <app id> rare               # rarely used app
adb shell cmd jobscheduler run -f <app id> <job id>         # run the background re-check now
adb shell svc wifi disable; adb shell svc data disable      # offline
adb shell dumpsys activity service com.google.android.gms/com.google.android.location.internal.GoogleLocationManagerService | grep uniradar   # registered circles
```
