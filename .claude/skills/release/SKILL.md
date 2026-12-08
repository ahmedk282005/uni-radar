---
name: release
description: Ship Uni Radar changes to phones and the web — live database migrations, over-the-air updates, new Android APKs and iPhone (TestFlight) builds, web version. Use when the user asks to ship, release, publish or deploy.
---

# Release

Every step that changes something live needs the user's OK in this conversation.

1. **Checks:** `npx tsc --noEmit`, `npm test`, and for database changes `npm run test:db`.
   The branch is merged into `master` through a pull request with green CI.
2. **Database first** (only if `supabase/migrations/` changed): the new app may need it.
   `npx supabase db push --remote=<ref> --dry-run`, then without `--dry-run --yes`. Verify
   read-only and run `npx supabase db advisors --remote=<ref>`.
3. **JS-only or native?** Compare
   `npx expo-updates fingerprint:generate --platform android` (and `--platform ios`) with the
   installed builds' runtimes. The fingerprint also hashes the root `.gitignore`, `app.json`/`app.config.ts`
   (except `version`, `versionCode`, `buildNumber`), `package.json` scripts, plugins and icons.
   Two channels: the maintainer's phone is on `preview`, friends' APK and the iPhone
   TestFlight build on `production`. Updates use `--platform all`, so iPhones get them too
   (an update only reaches builds with the same runtime, so publishing iOS is harmless).
   - Same → over-the-air update. Maintainer's phone first:
     `npx eas-cli@latest update --channel preview --environment preview --platform all -m "<what changed>"`.
     Once the user has checked it on their phone (one app start; phones without #81 yet need two) and says OK, promote that
     exact update to friends:
     `npx eas-cli@latest update:republish --channel preview --destination-channel production --platform all -m "<what changed>"`.
   - Different → new APKs. First raise `version` in `app.json` through a PR to `master`, so
     both APKs are built with it: the middle number for a new APK (1.1.0 → 1.2.0), the last
     one for an APK that only fixes or refreshes something (1.1.0 → 1.1.1). OTA updates never
     change it; Settings shows them by date. The build number (`versionCode`) counts itself.
     Then maintainer first:
     `npx eas-cli@latest build --platform android --profile preview` (installed by hand on the
     maintainer's phone), then after their OK
     `npx eas-cli@latest build --platform android --profile production` and
     `bash scripts/release-android.sh <apk> "<notes>"` (newest GitHub release; the download
     page and the NFC sticker link to it; it stops if this version was already released, i.e.
     the number wasn't raised). Check a release build starts (R8). Both builds come
     from the same commit, so they share the runtime and the republish above reaches both.
   - iPhone native change → `npx eas-cli@latest build --platform ios --profile production --auto-submit`
     (the maintainer runs it: Apple login), then in App Store Connect → TestFlight the build goes
     to the internal group (maintainer's iPad) and, after their OK, to the external "Friends" group.
     TestFlight builds expire after 90 days: make a new one before that.
     It shares `version` with the APK: a rebuild before the 90 days keeps the number (the
     build number counts itself).
     Before any iOS build: all Expo packages on one SDK patch line (`npx expo install --fix`
     after changing `expo`); a mixed line crashed build 4 at launch (see DECISIONS, Dec 8).
     Test devices without TestFlight (ad hoc, profile `ipad-testing`): the device owner opens the
     link from `npx eas-cli@latest device:create`, then `npx eas-cli@latest build:resign
     --platform ios --target-profile ipad-testing --source-profile ipad-testing`, tick every
     device, and share the NEW build's install link. A re-sign only adds devices; it can't fix
     a crash.
   - Refresh the friends' APK whenever the JS inside it lags far behind the latest update: new
     installs start on the APK's own screens until the update arrives (APKs built before #81:
     until their second start).
4. **Web version:** pushing `master` publishes the download page and `/app` via
   `.github/workflows/pages.yml`. Watch `gh run list --branch master` until green.
5. **Wrap up:** README current, issues closed (`Fixes #n`), a `docs/DECISIONS.md` line if
   something was decided, and exact steps for the user to test it on their phone
   (an OTA update shows up on the first open, or after coming back from a 5+ minute break;
   a phone that doesn't have #81 yet needs two starts).
