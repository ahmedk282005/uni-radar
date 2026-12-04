# CLAUDE.md — Uni Radar

Expo (React Native) + TypeScript app for a private friend group at TUHH: geofencing detects who
is on campus, the radar shows friends at uni, plus notes and plans. Android APK + a web version
for iPhones (Shortcuts automations) until the iOS app. In beta with real friends since 2026-12-04.
Product: `docs/SPEC.md` · how it works: `docs/ARCHITECTURE.md` · why: `docs/DECISIONS.md`.

## How we work

- **All work lives in GitHub Issues**, grouped into milestones (1 Beta-ready, 2 Easy to use,
  3 iPhone app, 4 Notifications, 5 Campus app) and labelled `area: …`, type, `priority: …`.
  New feedback or ideas → create an issue (`gh issue create`), never a loose list in a file.
  Issues are public: no testers' names, quotes or contact details in them.
- **Never start building until the user says "start building".** Until then: investigate
  read-only, log issues, answer questions.
- When building: one issue per branch (`<number>-short-name`), small commits that each leave
  the app working, a pull request that says `Fixes #<n>`, CI green before merging.
- Ship to the maintainer's phone first (update channel `preview`), then to friends (`production`)
  (release skill: `/release`).
- **Build, don't teach.** Summaries short: what changed, test results, how to test it on the phone.
- Ask before adding dependencies, before deleting or overwriting real data, before any live
  database or hosted change, and when a product decision isn't covered by an issue or the spec.
- Testers don't read the download page: guidance belongs in the app, where it's needed.
- Add a line to `docs/DECISIONS.md` whenever something important is decided.
- **Keep `README.md` current without being asked**: features, roadmap, setup commands,
  structure or download link change → update it in the same commit or push. The repo is public
  (CV showcase): check every push for keys, the Supabase project ref, real invite codes, emails.

## Privacy rules — never break these

1. Never send or store raw coordinates on the server; the server only gets `status`,
   `building`, timestamps, notes and plans.
2. No location history: one `presence` row per user, overwritten.
3. Never log coordinates, not even in debug code.
4. Ghost mode wins: no presence updates from any code path while hidden.
5. Location is only evaluated for campus geofences.

## Security rules

- Every table has RLS, with its policies and explicit grants (nothing for `anon`) in the same
  migration, and pgTAP tests in `supabase/tests/`.
- Only the publishable key goes in the app/web (`EXPO_PUBLIC_SUPABASE_*` in `.env`). The secret
  key and database password never go in the app, Git or chat. `.env` is gitignored.

## Code conventions

- TypeScript strict, no `any`; function components and hooks; comments explain *why*.
- Files `kebab-case.ts`, components `PascalCase.tsx`. Screens in `src/app/` (every file is a
  route); everything else in `src/features/<feature>/`, shared UI in `src/components/ui/`,
  colours only from `src/theme/` (no hex values in screens).
- Supabase calls only inside `src/features/*`, never in screens.
- Every screen that fetches data handles loading and error states.
- Unit-test pure logic (`*.test.ts`), never real GPS.
- Before saying something is done: `npx tsc --noEmit`, `npm run lint`, `npm test` (and `npm run test:db` for
  database changes) pass, plus exact steps to test it on the phone.

## Commands (Expo SDK 58)

```bash
npm install                    # dependencies
npx expo install <package>     # add a package (SDK-compatible version) — ask first
npx expo start                 # dev server
npx expo run:android           # dev build on a device/emulator (emulator: -PreactNativeArchitectures=arm64-v8a)
npx tsc --noEmit               # type-check
npm run lint                   # ESLint (errors fail CI)
npm test                       # unit tests (Jest)
npm run db:start               # local Supabase in Docker (colima start first)
npm run test:db                # RLS tests (pgTAP) on the local database
npx supabase migration new <name>   # new migration
npx supabase db query "<sql>"  # SQL on the local database
bash scripts/build-web.sh      # web version into site/app
gh issue list --milestone "1 · Beta-ready"   # what's planned
```

Shipping commands (OTA updates, APK releases, live database) are in the `release` skill.
Area-specific notes load automatically from `.claude/rules/` when touching those files.
