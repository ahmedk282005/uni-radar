# CLAUDE.md — Campus Radar

Expo (React Native) + TypeScript app for a private friend group at TUHH: geofencing detects who
is on campus, the radar shows friends at uni, plus notes and plans. Android APK + iPhone app on
TestFlight (the web version was retired on 2026-12-09). In beta with real friends since 2026-12-04.
Product: `docs/SPEC.md` · how it works: `docs/ARCHITECTURE.md` · why: `docs/DECISIONS.md` ·
running it (monitoring, backups, incidents, keys): `docs/OPERATIONS.md` · security evidence and
remaining risks: `docs/SECURITY-REPORT.md` (update it when a protection or risk changes) · what
happens to personal data (GDPR record + DPIA draft): `docs/DATA-PROTECTION.md`.

## How we work

Several Claude threads work on this repo at the same time, each started by the project
coordinator with its task. A thread starts work as soon as its instructions say so.

- **All work lives in GitHub Issues**, grouped into milestones (1 Beta-ready, 2 Easy to use,
  3 iPhone app, 4 Notifications, 5 Campus app, 6 One-to-one friends, 7 Everyone on campus,
  8 Official university app, 9 Daily campus life, 10 Public launch) and labelled `area: …`, type, `priority: …`.
  New feedback or ideas → create an issue (`triage` skill), never a loose list in a file.
  Issues are public: no testers' names, quotes or contact details in them.
- **Who's next** — every open issue has one of these labels:
  - `ready`: a thread can do it alone, start to finish.
  - `needs-owner`: waiting on the owner (device test, account, payment or product decision);
    a comment on the issue says exactly what. Ask the owner only for things like these.
  - `parked`: the owner put it aside on purpose; a comment says how to pick it up again.
  Move the label when that changes (decision made → `ready`; blocked on the owner → `needs-owner`).
- **One issue, one thread, one small PR.** Branch `<number>-short-name` from fresh `master`,
  small commits that each leave the app working, PR body says `Closes #<n>` so merging closes
  the issue. Don't touch files outside the issue and no repo-wide reformatting, so parallel
  PRs rarely conflict. Rebase on `master` before merging.
- **Merge your own PR** once checks pass locally and CI is green; no permission needed.
- **Phone tests are batched.** When a change needs a real device, add a `### Test on phone`
  checklist to the issue (exact steps) and label it `needs-owner`; the owner does several in
  one sitting instead of being pinged one by one.
- **Shipping** (`release` skill): JS changes go as an OTA update to `preview` (owner's phone)
  first, with no need to ask (owner, Dec 9), then to `production` (friends) only after the owner OKs it. A promotion copies a whole
  update group, i.e. everything merged so far, so only one thread (or the coordinator)
  promotes at a time, after the owner has OKed everything on `preview`. Native changes need a
  new EAS build and a GitHub release. The download page (`site/`) deploys itself when a push to
  `master` changes it.
- Ask the owner before adding dependencies, before deleting or overwriting real data, before
  any live database or hosted change, and when a product decision isn't covered by an issue
  or the spec. For a live database push or an Edge Function deploy, ask in a message for a typed
  yes, not with a decision card: the Mac's Remote Control session only accepts his own typed
  words, so a card would make him say yes twice (Dec 9; details in the `release` skill).
- Testers don't read the download page: guidance belongs in the app, where it's needed.
- Add a line to `docs/DECISIONS.md` whenever something important is decided.
- **Keep `README.md` current without being asked**: features, roadmap, setup commands,
  structure or download link change → update it in the same PR. The repo is public
  (CV showcase): check every push for keys, the Supabase project ref, real invite codes, emails
  (CI's `node scripts/check-public-repo.js` catches keys, the ref and personal emails; invite
  codes only a reader can spot).

## Privacy rules — never break these

1. Never send or store raw coordinates on the server; about location, the server only gets
   `status`, `building` and timestamps. Any new kind of stored data goes into the privacy policy
   (`site/privacy.html` + `site/datenschutz.html`), `docs/SPEC.md` §8 and the record in
   `docs/DATA-PROTECTION.md` in the same PR.
2. No location history: one `presence` row per user, overwritten.
3. Never log coordinates, not even in debug code.
4. Ghost mode wins: no presence updates from any code path while hidden.
5. Location is only evaluated for campus geofences.
6. People outside your groups and friends ("Everyone") only ever get numbers and anonymous
   avatars (emojis): never a name, user id or arrival time.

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
- Every text people see comes from a `strings.ts` (English + German side by side, `useStrings`),
  never a literal in a screen (#154). German uses "du".
- Every screen that fetches data handles loading and error states.
- Unit-test pure logic (`*.test.ts`), never real GPS.
- Before saying something is done: `npx tsc --noEmit`, `npm run lint`, `npm test` (and `npm run test:db` for
  database changes) pass, plus exact steps to test it on the phone (in the issue's checklist).

## Commands (Expo SDK 58)

```bash
npm install                    # dependencies
npx expo install <package>     # add a package (SDK-compatible version) — ask first
npx expo start                 # dev server
npx expo run:android           # dev build on a device/emulator (emulator: -PreactNativeArchitectures=arm64-v8a)
npx tsc --noEmit               # type-check
npm run lint                   # ESLint (errors fail CI)
npm test                       # unit tests (Jest)
npx deno@2 check supabase/functions/*/index.ts   # type-check Edge Functions (CI does it too)
npm run db:start               # local Supabase in Docker (colima start first)
npm run test:db                # RLS tests (pgTAP) on the local database
npx supabase migration new <name>   # new migration
npx supabase db query "<sql>"  # SQL on the local database
npx expo start --web           # local web build, only for visual checks (not published)
gh issue list --label ready     # what a thread can pick up
gh issue list --label needs-owner   # what waits on the owner
```

Shipping commands (OTA updates, APK releases, live database) are in the `release` skill.
Area-specific notes load automatically from `.claude/rules/` when touching those files.
