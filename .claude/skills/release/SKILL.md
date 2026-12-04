---
name: release
description: Ship Uni Radar changes to phones and the web — live database migrations, over-the-air updates, new Android APKs, web version. Use when the user asks to ship, release, publish or deploy.
---

# Release

Every step that changes something live needs the user's OK in this conversation.

1. **Checks:** `npx tsc --noEmit`, `npm test`, and for database changes `npm run test:db`.
   The branch is merged into `master` through a pull request with green CI.
2. **Database first** (only if `supabase/migrations/` changed): the new app may need it.
   `npx supabase db push --remote=<ref> --dry-run`, then without `--dry-run --yes`. Verify
   read-only and run `npx supabase db advisors --remote=<ref>`.
3. **JS-only or native?** Compare
   `npx expo-updates fingerprint:generate --platform android` with the installed build's
   runtime. The fingerprint also hashes the root `.gitignore`, `app.json`/`app.config.ts`,
   `package.json` scripts, plugins and icons.
   - Same → over-the-air update. Maintainer's phone first:
     `npx eas-cli@latest update --channel preview --environment preview --platform android -m "<what changed>"`
     (once friends are on their own channel, publish there after the maintainer has checked it).
   - Different → new APK: `npx eas-cli@latest build --platform android --profile preview`,
     then `bash scripts/release-android.sh <apk> "<notes>"` (newest GitHub release; the download
     page and the NFC sticker link to it). Check a release build starts (R8).
   - Also refresh the APK when new installs would start far behind the latest update.
4. **Web version:** pushing `master` publishes the download page and `/app` via
   `.github/workflows/pages.yml`. Watch `gh run list --branch master` until green.
5. **Wrap up:** README current, issues closed (`Fixes #n`), a `docs/DECISIONS.md` line if
   something was decided, and exact steps for the user to test it on their phone
   (an OTA update needs two app starts).
