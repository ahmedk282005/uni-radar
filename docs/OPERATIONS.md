# Operations

How Campus Radar is kept running: what runs where, how we notice problems, backups, what to do
when something breaks, and where the keys live. Written so that someone other than the maintainer
could take over. Shipping itself (database pushes, updates, builds) is in the `release` skill
(`.claude/skills/release/SKILL.md`); how the app works is in [ARCHITECTURE.md](ARCHITECTURE.md).

Facts about outside services were checked on 2026-12-09 and can change: check the linked pages.

## What runs where

| Part | Service | Plan | Who has access |
|---|---|---|---|
| Database, sign-in, live updates, Edge Functions, scheduled clean-ups (`pg_cron`) | Supabase, Frankfurt (`eu-central-1`) | Free | maintainer |
| Sign-in emails (confirm, reset password), German or English by the account's saved language: HTML and subjects are pasted by hand under Authentication → Emails, from `supabase/templates/` and `supabase/config.jsonc` (keep in sync) | Supabase custom SMTP through a dedicated Gmail account | Free | maintainer |
| App builds, over-the-air updates, push credentials (FCM, APNs) | Expo / EAS | Free | maintainer |
| Push delivery | Expo push service → Google FCM (Android), Apple APNs (iPhone) | Free | maintainer (Firebase project, Apple account) |
| iPhone app | Apple Developer Program, TestFlight | Paid yearly | maintainer |
| Code, CI, releases (APKs), download page | GitHub (public repo, Actions, Releases, Pages) | Free | maintainer |
| Mensa menu | OpenMensa (public API, no account) | — | — |
| Campus events | Public calendars (`.ics`, no account): the AStA's and the student councils' (asta.tuhh.de/events, kept at Google Calendar and on the AStA's Nextcloud) and TUHH's (intranet.tuhh.de/events/tuhh.ics), read by the `import-events` Edge Function at most hourly per source | — | — |

The phone keeps everything about positions to itself; the server only gets a status, a building
letter (if switched on), notes, plans and the social graph. See the privacy rules in CLAUDE.md.

## Noticing problems

- **Uptime check (hourly):** `.github/workflows/uptime.yml` checks the download page, the APK
  link and (once the `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` repo secrets exist, #183) sign-in,
  the database and the Edge Functions. Something down three tries in a row → an issue
  "Campus Radar is down" and a failure email; it closes itself when everything answers again.
  Run it by hand: Actions → Uptime → Run workflow, or `node scripts/check-uptime.js`.
- **CI on every change:** types, lint (incl. the privacy lint rule), unit tests, Edge Function
  type-check, the leak check, and all database tests incl. the schema guards. CodeQL scans for
  security bugs; Dependabot keeps the CI actions current.
- **Database health:** `npx supabase db advisors --remote=<ref>` (security and performance
  hints). Known and accepted on 2026-12-09: "authenticated security definer function" for every
  app function (that's the design: all writes go through functions that check `auth.uid()`),
  "RLS enabled, no policy" on `private` tables and `feedback` (nobody reads them directly), two
  unindexed foreign keys and two tables without a primary key (#185).
- **Campus events import:** `select * from private.event_imports` (dashboard → SQL editor) shows
  when each source (asta, tuhh) was last read, how many events it had and the last error, which
  names the calendar. An error is retried an hour later on its own. If only some of a source's
  calendars fail, the others are still saved but nothing is deleted until all answer again. If a
  calendar link changes or a council adds one (compare with the "Abonnier-Link"s on
  asta.tuhh.de/events), update `_shared/event-sources.ts` and deploy `import-events`; no app update
  is needed.
- **Logs:** Supabase dashboard → Logs (API, Postgres, Auth, Edge Functions). The free plan keeps
  them for **1 day**, so look soon after a report.
- **Crashes on phones:** not collected yet. Testers report through Settings → Feedback (stored in
  `feedback`, read in the dashboard). Crash reporting is planned in #160.

## Usage numbers

How many people use the app, without tracking anyone (#175). Supabase dashboard → SQL Editor:

```sql
select * from private.usage_weekly order by week_of desc;   -- one row per week (Monday)
select * from private.usage_daily order by day desc limit 14; -- the last two weeks, day by day
```

- `opened_in_week`: people who opened the app at least once that week (weekly active). Also
  `opened_per_day` (average daily active), `at_uni_in_week` / `at_uni_per_day` (with the app at
  uni), `peak_at_uni` (most at uni at once, from the hourly checks).
- `week4_retention_percent`: of the people who signed up 28 days before a day of that week, how
  many opened the app in the 7 days up to it. Empty until the numbers are four weeks old.
- `plans`, `plans_with_two_in`: plans that took place, and how many got at least one more
  "I'm in" than the person who posted them.
- Counting starts when the migration is live; app opens only once the update that calls
  `note_app_open()` has reached phones. A day's totals are final after its 23:59 check.
- What counts as what: `supabase/migrations/20261209112000_usage_numbers.sql`.

## Backups

**The free Supabase plan has no automatic backups** ([pricing](https://supabase.com/pricing):
"Automatic backups: not included"; Pro has daily backups kept 7 days). What would be lost
without one: accounts, names, groups and memberships, friendships and codes, settings. Statuses,
notes and plans are short-lived anyway.

The owner's choice for now (Dec 9, #184; Pro once the university gets involved): make a copy **before every live database push**,
on the Mac (never into the repo, a chat or a cloud folder: it holds personal data):

```bash
mkdir -p ~/campus-radar-backups && chmod 700 ~/campus-radar-backups
d=~/campus-radar-backups/$(date +%Y-%m-%d-%H%M)
npx supabase db dump --remote=<ref> -f "$d-schema.sql"
npx supabase db dump --remote=<ref> --data-only -f "$d-data.sql"
# Copies older than 30 days go (owner, Dec 9; the privacy policy promises it):
find ~/campus-radar-backups -type f -mtime +30 -delete
```

Not yet tried on the live project: if it asks for the database password, add `-p` (the password
is in the dashboard under Database settings, or reset it there). Check once that the data file
contains `auth.users`; if not, dump that schema too (`--schema auth`). Copies are deleted after
**30 days** (the `find … -delete` line above; owner's pick, Dec 9, and promised in the privacy
policy): old copies keep data of people who deleted their account. If no push happens for a
while, run that line by hand.

**Restoring** (only after thinking twice and with the maintainer): a new Supabase project, apply
`supabase/migrations/` with `db push`, then load the data file with `psql`. Phones need the new
address and key (EAS environment variables, new builds), so in practice restoring into the same
project is preferred.

## Free plan: pausing

Supabase pauses a free project after about a week of very little activity
([docs](https://supabase.com/docs/guides/platform/free-project-pausing)). The owner gets an
email a week before. A paused project can be resumed from the dashboard (organisation → project →
"Resume project") for up to a year, with its data. In the semester the app's own traffic keeps it
awake; the hourly uptime requests probably count as activity too, but that isn't documented, so
watch for the warning email in long breaks.

## When something breaks

1. **Is it us or them?** <https://status.supabase.com>, <https://www.githubstatus.com>,
   <https://status.expo.dev>. If it's a provider, wait and tell friends in the group chat.
2. **What changed last?** The newest OTA update, live migration or build is the usual suspect.
   `git log --oneline -15 origin/master` and the release notes in DECISIONS.md.
3. **Bad over-the-air update:** republish the previous good update group to `production`
   (`npx eas-cli@latest update:list --branch production` shows the groups; then
   `update:republish --group <previous group id> --destination-channel production`). The app
   switches on its next open. Never publish straight to `production` without the maintainer.
4. **Bad migration:** never edit an applied migration. Write a new one that undoes the change,
   test it locally (`npm run test:db`), push it with the maintainer's OK.
5. **A leaked key:**
   - *Publishable key* (it's in every app anyway): only matters if abused. Create a new one in
     the dashboard (Settings → API Keys), set it in the EAS environment and `.env`, ship a build,
     then disable the old one once friends have updated.
   - *Secret key or database password:* rotate **at once** in the dashboard; update the Edge
     Function secrets if needed (`npx supabase secrets list --remote=<ref>` shows their names). Check the logs for
     what it was used for.
   - *Gmail app password:* revoke it in the Google account, create a new one, paste it into
     Supabase → Authentication → Emails → SMTP settings.
6. **Afterwards:** a short issue saying what happened, why, and what stops it from happening
   again (no names of testers: issues are public).

## Reports

People can report a person or a plan and block a person (#173). Each report is stored in
`private.reports` (deleted after 90 days) and emailed to the app mailbox by the `report-email`
Edge Function ("Campus Radar report #12: Harassment", with the account and plan ids).
Look at every report **within a day** (app stores ask for timely responses):

1. Read it in the email; the full row is in Supabase → Table editor → `private.reports`.
2. Decide: nothing to do, ask the person to change their name/note (their email is in
   Authentication → Users), delete a plan (`delete from public.plans where id = …`), or delete an
   account that breaks the rules (Authentication → Users → Delete user). A **photo** (#321):
   Storage → `avatars` → the folder named after the reported account id → `photo.jpg` shows it;
   delete it there if it breaks the rules (the person's friends see their initials again). The
   email has no copy of the photo, so look before the person changes it. Before deleting an
   account in Authentication → Users, delete its photo in Storage first, or the file stays behind
   (Storage doesn't delete a person's files with their account).
3. Answer the reporter if they wrote something that needs an answer.

If no email arrives, check the function's logs (Edge Functions → report-email → Logs) and its
secrets; the reports are in the table either way.

## Keys and accounts (where they live, never in Git)

| Secret | Lives in | Used by |
|---|---|---|
| Supabase URL + publishable key | `.env` on the Mac, EAS environment "preview", GitHub secrets for the uptime check | app, uptime check |
| Supabase secret key | Supabase (Edge Functions get it automatically) | Edge Functions |
| Database password | maintainer's password manager | `db dump` / `psql` if asked |
| FCM service account, APNs key | EAS credentials | push delivery |
| `EXPO_ACCESS_TOKEN` (optional) | Supabase function secrets | Edge Functions → Expo push |
| Gmail app password | Supabase → Authentication → Emails → SMTP settings | sign-in emails |
| `REPORT_SMTP_USER`, `REPORT_SMTP_PASSWORD` (Gmail address + an app password), optional `REPORT_EMAIL_TO` | Supabase function secrets | `report-email` (reports to the app mailbox) |
| Apple, Google, Expo, GitHub, Supabase logins | maintainer | everything above |

The repo itself is checked for leaks on every push (`scripts/check-public-repo.js`) and by
GitHub's secret scanning with push protection.

**Takeover:** everything is tied to the maintainer's personal accounts. For an official version
the university will want a second admin on each service (Supabase organisation, Expo account,
Apple team, GitHub repo) and two-factor login with recovery codes stored offline. A new person
starts with CLAUDE.md, this file, ARCHITECTURE.md and the release skill.
