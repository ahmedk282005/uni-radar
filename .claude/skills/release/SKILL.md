---
name: release
description: Ship Campus Radar changes to phones — live database migrations, over-the-air updates, new Android APKs and iPhone (TestFlight) builds, the download page. Use when the user asks to ship, release, publish or deploy.
---

# Release

Steps that reach the owner's own phone only (an update or build on the `preview` channel) need
no OK: the owner said so on Dec 9, 2026. Every step that reaches friends or changes something
live for everyone (promotion to `production`, friends' APK, TestFlight external group, live
database changes) needs the user's OK in this conversation.

**Ask for live database pushes and Edge Function deploys in words, not with a card** (owner,
Dec 9, 2026: he shouldn't have to say yes twice). The Remote Control session on the Mac only
takes the owner's own typed words as approval for a live change. That is a built-in safety rule
of Remote Control, not something this repo sets: a card tap reaches it secondhand, through
the thread, so it can't tell the tap came from him. A standing "card taps count" rule in this
file was tried on Dec 9 (PR 239) and the session still asked for typed words. So:
- Don't post a decision card for a live push. Ask once in a message, naming exactly what goes
  live, and ask him to reply with a short sentence such as "yes, push study spaces live".
- Start the Remote Control session with `message_id` set to **his reply**, so his own words
  reach the session directly. In the instructions, name every migration file or function covered.
- The session backs up first (step 2), pushes or deploys only what was named, and stops without
  pushing if the dry run lists anything else.

Promotion to `production`, friends' APK and TestFlight's external group still need the
owner's OK in the conversation, as before.

1. **Checks:** `npx tsc --noEmit`, `npm test`, and for database changes `npm run test:db`.
   The branch is merged into `master` through a pull request with green CI.
2. **Database first** (only if `supabase/migrations/` changed): the new app may need it.
   **Back up first**: the free plan has no backups, so dump the live database on the Mac
   (commands in `docs/OPERATIONS.md` → Backups; never into the repo or a chat).
   `npx supabase db push --remote=<ref> --dry-run`, then without `--dry-run --yes`. Verify
   read-only and run `npx supabase db advisors --remote=<ref>`.
3. **JS-only or native?** Compare
   `npx expo-updates fingerprint:generate --platform android` (and `--platform ios`) with the
   installed builds' runtimes. The fingerprint also hashes the root `.gitignore`, `app.json`/`app.config.ts`
   (except `version`, `versionCode`, `buildNumber`), `package.json` scripts, plugins and icons.
   Two channels: the maintainer's phone is on `preview`, friends' APK and the iPhone
   TestFlight build on `production`. Updates use `--platform all`, so iPhones get them too
   (an update only reaches builds with the same runtime, so publishing iOS is harmless).
   Every release gets the next version number first (`node scripts/version.js` shows where
   things stand): same runtime → next patch (1.1.0 → 1.1.1), new runtime → next minor
   (1.1.3 → 1.2.0), major only when the user decides. Write it with
   `node scripts/version.js bump patch|minor` in the PR you publish from (or a tiny PR of its
   own), as the last PR of the release, and merge. The "Tag release" workflow then tags the merge
   commit `vX.Y.Z` within a minute (cloud sessions can't create tags themselves); check with
   `git ls-remote --tags origin vX.Y.Z`. If it failed (red run), the number was taken: bump again
   on fresh master. Anything merged after the tag needs the next number. Publish from exactly the
   tag; on the Mac: `git fetch origin --tags && git worktree add --detach /tmp/uni-radar-ota vX.Y.Z`.
   (By hand, e.g. for a commit that merged without a bump: `node scripts/version.js tag <commit>`
   on the Mac.)
   - Same → over-the-air update. Maintainer's phone first:
     `npx eas-cli@latest update --channel preview --environment preview --platform all -m "X.Y.Z: <what changed>"`.
     Once the user has checked it on their phone (one app start; phones without #81 yet need two) and says OK, promote that
     exact update to friends (it keeps its number, so friends may jump from 1.1.0 to 1.1.2):
     `npx eas-cli@latest update:republish --channel preview --destination-channel production --platform all -m "X.Y.Z: <what changed>"`.
     Without someone at the keyboard (Remote Control), `--channel preview` asks which update to
     copy and stops, so check `update:list --branch preview` first and copy each platform's group:
     `npx eas-cli@latest update:republish --group <android group id> --destination-channel production -m "X.Y.Z: …"`,
     then the same with the iOS group id (Dec 15).
   - Different → new APKs, with the next minor number (above), so both APKs and the iPhone
     build come from the same tagged commit. The build number (`versionCode`/`buildNumber`)
     counts itself. Then maintainer first:
     `npx eas-cli@latest build --platform android --profile preview` (installed by hand on the
     maintainer's phone), then after their OK
     `npx eas-cli@latest build --platform android --profile production` and
     `bash scripts/release-android.sh <apk> "<notes>"` in that same checkout (newest GitHub
     release under the tag `vX.Y.Z`; the download page and the NFC sticker link to it; it stops
     if this number was already released or belongs to other code). Check a release build
     starts (R8). Both builds come from the same commit, so they share the runtime and the
     republish above reaches both.
   - iPhone native change → `npx eas-cli@latest build --platform ios --profile production --auto-submit`
     (the maintainer runs it: Apple login), then in App Store Connect → TestFlight the build goes
     to the internal group (maintainer's iPad) and, after their OK, to the external "Friends" group.
     TestFlight builds expire after 90 days: make a new one before that.
     It shares the version number with the APK: a rebuild of the same tagged commit keeps it,
     a rebuild with newer code (same runtime) gets the next patch number.
     Before any iOS build: all Expo packages on one SDK patch line (`npx expo install --fix`
     after changing `expo`); a mixed line crashed build 4 at launch (see DECISIONS, Dec 8).
     Test devices without TestFlight (ad hoc, profile `ipad-testing`): the device owner opens the
     link from `npx eas-cli@latest device:create`, then `npx eas-cli@latest build:resign
     --platform ios --target-profile ipad-testing --source-profile ipad-testing`, tick every
     device, and share the NEW build's install link. A re-sign only adds devices; it can't fix
     a crash.
   - **Tell people to install it (#264):** once a new build is actually downloadable for friends
     (Android: the GitHub release is out; iPhone: the build is in the external "Friends" group,
     after Beta App Review), set that platform's `version` in `site/latest-version.json` to the
     new X.Y.0 and push to `master`. Apps on an older install then show "New version available ·
     Update" (download page / TestFlight). Never before it's downloadable: the banner would send
     people to the old build. Only installs that still get updates over the air see it.
   - Refresh the friends' APK whenever the JS inside it lags far behind the latest update: new
     installs start on the APK's own screens until the update arrives (APKs built before #81:
     until their second start). Same runtime, so build it from the newest update's tag (same
     code, same number) or give newer code the next patch number.
4. **Download page:** a push to `master` that changes `site/` publishes it (and the `/app` page
   that forwards old web-version links to the app) via `.github/workflows/pages.yml`. Watch
   `gh run list --branch master` until green. There is no web version of the app any more
   (retired Dec 9, 2026).
5. **Wrap up:** README current, issues closed (`Fixes #n`), a `docs/DECISIONS.md` line if
   something was decided, and exact steps for the user to test it on their phone
   (an OTA update shows up on the first open, or after coming back from a 5+ minute break;
   while the app stays open, or after a shorter break, the "New version ready · Restart" banner
   offers it within about 5 minutes (#143); a phone that doesn't have #81 yet needs two starts).
