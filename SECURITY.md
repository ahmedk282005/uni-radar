# Security

Campus Radar shows friends whether they're on campus, so its data is personal. Thanks for helping
keep it safe.

## Reporting a problem

Please **don't open a public issue** for a security problem. Use GitHub's private reporting
instead: the repo's **Security** tab → **Report a vulnerability**. Only the maintainer sees it.
The maintainer aims to answer within a week, and a fix for anything that exposes someone's data comes before other work.

Please don't test against other people's accounts or data. A local copy of the whole backend runs
in Docker (`npm run db:start`, see the README), with the same rules as the live one.

## What protects the data

- **No positions on the server.** Phones work out "at uni" / "not at uni" (and, if someone turns it
  on, a building letter) themselves; coordinates never leave the phone, and no history is kept
  (one status row per person, overwritten). See the privacy rules in [CLAUDE.md](CLAUDE.md).
- **Row-level security on every table**, nothing for signed-out visitors, and every write is
  checked against who is calling: a few columns of your own rows directly, everything else
  through database functions. These rules are tested on every change
  (`supabase/tests/`, including schema-wide guards in `15_schema_guards.test.sql`).
- **Only the publishable key is in the app.** The secret key and the database password are never in
  the app, this repo or CI logs; CI fails if a key, the project's address or a personal email
  shows up in the repo (`scripts/check-public-repo.js`).
- **Automatic checks:** GitHub secret scanning with push protection, CodeQL code scanning,
  Dependabot updates for CI actions (pinned to exact commits), npm signature checks, and attack
  tests that try to break in from the outside (`scripts/attack-tests/`).

The full picture (threats, every protection with its evidence, the OWASP checklists and the risks
that remain): [docs/SECURITY-REPORT.md](docs/SECURITY-REPORT.md).

How it all fits together: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Why it was built this way:
[docs/DECISIONS.md](docs/DECISIONS.md).

## Supported versions

Only the newest version gets fixes. Phones receive JavaScript fixes as over-the-air updates
within a day; a fix that needs a new install comes with a new release on the download page and
TestFlight.
