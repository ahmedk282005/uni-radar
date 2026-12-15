# Campus Radar security report

_As of 15 December 2026 (first written 11 December). Written for people who want to know whether Campus Radar is safe to use
at TUHH, including people who aren't programmers. Every claim links to the code or test that
backs it; the [glossary](#glossary) explains the technical words._

How to report a problem: [SECURITY.md](../SECURITY.md) (privately, never as a public issue).

## Summary

Campus Radar knows something sensitive: whether a person is on campus right now. It is built so
that even a skilled attacker who downloads the app, reads all of its (public) code and signs up
gets **nothing beyond what a normal user may see**.

- **No positions on the server, ever.** Phones decide "at uni / not at uni" themselves; GPS
  coordinates never leave the phone, and the server keeps no history (one status row per person,
  overwritten).
- **Every request is checked by the database itself.** All 32 tables have row-level security;
  signed-out visitors get nothing at all; every change is checked by the database against who
  is calling.
- **Proven by attacks, on every change.** 727 database tests and 28 real attacks from the outside
  run automatically before any change can reach the app. One of those attacks found a real
  (small) leak during this review; it was fixed the same day.
- **Honest limits.** The [remaining risks](#remaining-risks) section lists what is not solved yet
  and what it would take, for example tying sign-up to TUHH accounts (#158).

| Evidence | Number | Where |
|---|---|---|
| Database tests (pgTAP), run on every change | 727 tests in 31 files | [`supabase/tests/`](../supabase/tests) |
| Attacks from the outside, run on every change | 28, all blocked | [`scripts/attack-tests/`](../scripts/attack-tests) |
| Tables with row-level security | 32 of 32 | guard in [`15_schema_guards.test.sql`](../supabase/tests/15_schema_guards.test.sql) |
| Database functions a signed-out visitor can call | 0 of 96 (all of ours) | same guard + attack tests |
| Automatic code scanning | CodeQL (security-extended), secret scanning, leak check | [`.github/workflows/`](../.github/workflows) |

## What we protect

| What | Why it matters |
|---|---|
| Whether someone is on campus now, and in which building (if they share it) | Could be used to follow or stalk a person |
| Names, friendships, group memberships | Shows who knows whom |
| Notes, plans ("Mensa at 12?"), answers | Private conversations |
| Email addresses and passwords | Account takeover, also on other sites if a password is reused |
| Invite codes, friend codes, status links | Keys that let someone join a group or set a status |
| Profile photos (optional, #321) | A face identifies a person anywhere; a photo file can also carry where it was taken |
| Wallet items (library card number, enrollment certificate) | Stay on the phone only, never uploaded |
| TUNE feed link (#333) | Works like a password to a student's exam messages: phone only, never uploaded or logged |
| The app itself and its updates | Whoever controls an update controls every phone running it |

## Who might attack, and how apps get attacked

| Attacker | Typical goal | Typical method |
|---|---|---|
| A curious or obsessive person with an account | Find out where a specific person is | Read the API directly instead of using the app, guess ids or codes |
| Someone who unpacked the app (APK) | Find keys or hidden admin functions | Read the app's code and its public key, call every server function |
| A spammer or vandal | Flood the app with groups, plans or feedback | Scripts that repeat one action thousands of times |
| Someone on the same Wi-Fi | Read or change traffic | Intercepting connections |
| Someone who gets a person's email or phone | Take over that account | Password reset links, stolen sessions, phone backups |
| Supply-chain attacker | Run their code inside our build or server | A poisoned GitHub Action or npm package |
| Someone who takes over the maintainer's accounts | Ship a malicious update to every phone | Phishing the Expo, GitHub or Supabase login |

These match the industry's standard lists: the
[OWASP Mobile Top 10 (2024)](https://owasp.org/www-project-mobile-top-10/) and the
[OWASP API Security Top 10 (2023)](https://owasp.org/API-Security/editions/2023/en/0x11-t10/);
see the [mapping](#owasp-mapping) below. The most common real-world mobile-backend failure is the
first one on the API list: the server trusts the app and forgets to check *who* asks for *which*
record. That is why Campus Radar puts every check in the database, not in the app.

## How it is built (and where the walls are)

```
 Phone (Campus Radar app)                 Supabase, Frankfurt (EU)
 ┌──────────────────────────┐   HTTPS    ┌──────────────────────────────────────────────┐
 │ GPS → "at uni?" decided  │ ─────────▶ │ Auth (sign-in, bcrypt passwords)             │
 │ here; coordinates stay   │            │ Data API ─▶ Postgres: row-level security on  │
 │ on the phone             │ ◀───────── │             every table, checked functions   │
 │ Login session in app     │  Realtime  │ Realtime (only rows you may read)            │
 │ storage; public key only │            │ Edge Functions (push, reports, calendars)    │
 └──────────────────────────┘            └──────────────────────────────────────────────┘
        ▲ updates (EAS, Expo)                      ▲ changes only via reviewed migrations
        └── built by GitHub Actions from this public repository
```

The app is **untrusted**: anyone can replace it with their own script. So the app holds only the
*publishable* key, which by itself unlocks nothing; what a request may do depends on the signed-in
person and the database's rules.

## Protections, layer by layer

### 1. Location privacy (by design)

- Coordinates are compared with the campus outline on the phone; the server only receives
  `at uni` / `not at uni`, optionally a building letter, and timestamps.
- No history: one `presence` row per person, overwritten on every change.
- Ghost mode stops every status update from every code path.
- People outside your groups and friends ("Everyone") only ever see numbers and anonymous animal
  avatars, never a name, id, photo or arrival time.
- **Profile photos carry no location** (#321): phones hide the place, time and phone model inside
  photo files (EXIF, XMP). Before upload the app makes a fresh 512 px JPEG and then removes every
  metadata segment byte by byte, keeping only what's needed to draw the picture; anything after
  the picture's end (an iPhone's extra images) is dropped too.

Evidence: the privacy rules in [CLAUDE.md](../CLAUDE.md), the attack test "sees Alice in Everyone
only as an animal, never with a name or id", and
[`jpeg-metadata.test.ts`](../src/features/photos/jpeg-metadata.test.ts), which strips a real JPEG
carrying a GPS position, XMP and a comment and checks that the picture data is unchanged.

### 2. Sign-in and accounts

- **Passwords are stored only as bcrypt hashes** by Supabase Auth (see [hashing](#hashing)).
- **New passwords need at least 12 characters** (#310) and are checked against Have I Been
  Pwned's list of passwords from known data leaks without sending the password anywhere: only the
  first 5 characters of its SHA-1 hash leave the phone ("k-anonymity").
- **Email must be confirmed** before an account is used.
- **Email links can't be stolen** (#291, PKCE): a password-reset or confirmation link only works
  on the phone that asked for it, once, within minutes. Before, the link itself carried a
  ready-to-use login, so anyone who saw the link (a shared screen, a forwarded email) could use it.
- Supabase Auth limits sign-in and email attempts per IP address.

Evidence: attack test "a stolen password-reset link can't sign anyone in";
[`recovery-link.test.ts`](../src/features/auth/recovery-link.test.ts).

### 3. The database: who may see and change what

- **Row-level security on every table** with explicit grants; signed-out visitors (`anon`) have no
  access to any table or function. The API description they see is empty.
- **Narrow writes.** The app may change only a few columns of its own rows directly (your
  status, building and note; your name and two switches), enforced by column grants plus RLS.
  Everything else (joining a group, making a plan, blocking someone) goes through database
  functions that first check `auth.uid()`, the signed-in person, and only act for them.
- **Hardened functions:** all 97 of our functions run with an empty `search_path` (a known Postgres
  hijacking trick doesn't work), and the server-only ones can't be called by app users at all.
- **Private schema:** internal tables (pings, blocks, invite-code failures, Everyone avatars) live
  in a schema the API doesn't expose.
- **Schema guards** fail the build if anyone adds a table without RLS, a function without an
  empty `search_path`, a grant to signed-out visitors, a new writable column, or a writable text
  column without a length limit (#296).
- **Limits against flooding** (#296): named feedback 5 an hour / 20 a day, anonymous feedback
  30 an hour in total, 10 new groups a day, 20 open plans per person, 10 wrong invite or friend
  codes an hour.
- **No name lookups by id** (#304): blocking only works for people you know, so an account id
  can't be turned into a name.
- **Profile photos** (#321) are files in a private Storage bucket, guarded by row-level security
  on Storage's own table: one file per person at a fixed name (an account can't fill the bucket),
  JPEG only, at most 200 KB. Your groups and friends may only *download* your photo: no signed
  links (which would keep working for anyone after a friendship ends) and no listing. Blocking
  hides the photo both ways, even inside a shared group. Strangers, friend requests and signed-out
  visitors get nothing. An account can't be deleted while its photo is stored, because a file
  deleted by the database would stay behind.

Evidence: [`supabase/tests/`](../supabase/tests) (727 tests), especially
`15_schema_guards`, `24_abuse_limits`, `27_profile_photos`; attack tests "reads every table and finds nothing of Alice",
"calls every database function with Alice's ids and learns nothing", "can't write columns the app
never writes".

### 4. Live updates (Realtime)

- Live status changes are filtered by the same row-level security: you only hear about rows you
  may read. Attack test: a stranger listening while Alice changes her status hears nothing, while
  a group member (the control) does.
- The campus "I'm here" floats use a private channel with its own access rules.

### 5. Server functions (Edge Functions)

- Every function checks the caller's login itself (`callerId`) and refuses others with 401; the
  iPhone status link checks its token's hash instead. The database decides what each call may
  trigger (for example `claim_arrival_notifications` only hands out notifications that are due).
- The calendar import only fetches a fixed list of AStA/TUHH calendar addresses, never an address
  from a request (no server-side request forgery).
- Secrets (secret key, SMTP password) exist only as server environment variables, never in the app
  or the repository.

### 6. Network

- Everything goes over HTTPS/TLS to Supabase (Frankfurt, EU) and Expo. Supabase encrypts stored
  data with AES-256 and is audited for SOC 2 Type 2 and ISO 27001.
- Logins travel in a header, never in a cookie, so other websites can't use them (no CSRF).

### 7. On the phone

- Wallet items (library card, enrollment certificate) and GPS never leave the phone.
- The TUNE feed link (#333) stays on the phone too: the app only accepts and reads
  `https://tune.tuhh.de` links, never logs them, opens message links only if they point into TUNE,
  and removes the link (plus TUNE notifications on screen) on sign-out and account deletion.
  Remaining risk: it sits in the app's private storage like the login, so until the next app
  install Android phone backups can include it (#313); anyone who gets the link can read that
  student's messages until it is renewed in TUNE.
- The login session lives in the app's private storage. Next app install: Android phone backups
  will skip it (#313).
- Optional Face ID / fingerprint app lock is built and comes with the next app install (#241).

### 8. Group invites

See [Group invites: how safe are they?](#group-invites-how-safe-are-they).

### 9. Build pipeline and updates (supply chain)

- **GitHub Actions pinned to exact commits** (#311): a tag like `v7` can be moved by whoever
  controls that repository (this happened to `tj-actions/changed-files` in March 2025); a commit
  SHA can't. Dependabot proposes updates monthly.
- CI jobs get a **read-only token**, and checkouts don't keep it on disk (except the job that
  tags releases).
- npm packages install exactly from the lock file, and CI checks their **registry signatures**
  (`npm audit signatures`: all 1,373 packages verified, 389 of them also with a build
  attestation saying where they were built). Server functions import one exact library version.
- **Code scanning:** CodeQL on every change; GitHub secret scanning with push protection; a
  custom check (`scripts/check-public-repo.js`) fails the build if a key, the project's address
  or a personal email appears anywhere in this public repository.
- **Master is protected:** no force-push, no deletion, and the `check`, `database` and
  `attacks` jobs must pass before anything reaches it.

### 10. Operations

- An uptime check (download page, APK, server) opens an issue when something is down. It is
  meant to run hourly, but GitHub's scheduler has started it only a few times so far (#246).
- A full database backup on the maintainer's computer before every live database change (the
  free Supabase plan has no automatic backups); copies are deleted after 30 days.
- A runbook for incidents and keys: [`docs/OPERATIONS.md`](OPERATIONS.md).

## Hashing

A **hash** is a one-way fingerprint: easy to compute from the original, practically impossible to
turn back. Storing only the hash means a stolen database doesn't reveal the original.

| Data | Hashed? | How / why |
|---|---|---|
| Passwords | **Yes, bcrypt** | Supabase Auth stores only a salted bcrypt hash. bcrypt is deliberately slow, so guessing billions of passwords against a stolen hash takes years, and the 12-character minimum makes it much longer still. |
| Status links (iPhone Shortcuts) | **Yes, SHA-256** | The link is a password in a URL; the server keeps only its SHA-256 hash (`private.status_links.token_hash`). The link holds 256 random bits, far too many to guess, so a fast hash is enough (bcrypt's slowness only matters for human-chosen passwords). Making a new link or deleting it ends the old one. |
| Passwords checked against leaks | **SHA-1, 5 characters only** | Only the first 5 characters of the hash go to Have I Been Pwned; the real check happens on the phone. |
| Email addresses | **No** | The server must send emails (confirmation, password reset), so it needs the real address; a hash can't be turned back into one. Protected instead by row-level security (no function returns another person's email; only "Download my data" returns your own), encryption at rest and TLS. Checked by the attack test "never gets anyone's email". |
| Invite and friend codes | **No** | They must be shown again in the app (to share them), which a hash can't do. Protected by randomness and the guessing limit (next section), and any member can renew a code. |
| Names, statuses, plans | **No** | Friends need to read them. Protected by row-level security. |

## Group invites: how safe are they?

An invite code is 6 characters from a 31-character alphabet (no look-alikes such as 0/O, 1/I),
generated by the database's cryptographic random generator: 31⁶ ≈ **887 million** possible codes.

- **Guessing one particular group's code:** after 10 wrong codes within an hour, an account
  can't join with any code (not even the right one) until the hour has passed; group and friend
  codes count together. Trying half of all codes
  would take one account about **5,000 years**.
- **Guessing any code at all:** with about 20 group and friend codes in use (December 2026), an
  even chance of hitting one takes roughly 30 million attempts: about **330 years** for one
  account, or over three years for 100 confirmed accounts working non-stop. At university scale
  (say 1,000 codes) those 100 accounts would need about a month, which is why longer codes and
  TUHH-only sign-up come before a university launch (see remaining risks).
- **Links and QR codes** carry the same code. The `/app` page and the app only accept the exact
  6-character format (anything else is ignored, so a crafted link can't inject anything), and the
  app always asks "Join this group?" before joining. A friend link only sends a request the other
  person must accept.
- **A shared code is like a shared key:** anyone in a chat where it was posted can join. Any member
  can renew the code to make the old one useless.

Evidence: attack test "after 10 wrong codes in an hour, even the right one is refused" (also for
friend codes); the invite tests in [`supabase/tests/`](../supabase/tests).

## Evidence: how anyone can check

Every pull request runs these jobs. The first three are required: `master` accepts nothing
until they pass. CodeQL reports its findings on the pull request and in the Security tab.

| CI job | What it proves |
|---|---|
| `check` | Type-check, lint, 858 unit tests, Edge Function type-check, leak check, package signatures |
| `database` | A fresh database with every migration; 727 pgTAP tests of the access rules and schema guards |
| `attacks` | A fresh backend (with Storage) attacked from the outside (28 attacks); the run's summary lists each one |
| `CodeQL` | Static analysis for security bugs in the app, scripts, functions and workflows |

The attack tests use "canaries" (the victim's id, email, name, note, codes, group name and plan
title) that must never appear in anything the attacker receives, and a **control** account (a real
group member) that must see the same data. So a broken test can't pass silently.

To run everything locally: see the README's Testing section.

## OWASP mapping

### OWASP Mobile Top 10 (2024)

| Risk | Campus Radar |
|---|---|
| M1 Improper Credential Usage | Only the publishable key in the app; secrets only on the server; leak check in CI |
| M2 Inadequate Supply Chain Security | Lock file, signatures check, actions pinned by SHA, Dependabot, CodeQL |
| M3 Insecure Authentication/Authorization | All authorization in the database (RLS + checked functions); PKCE email links |
| M4 Insufficient Input/Output Validation | Length/format CHECK constraints on every writable text column (guard-enforced); strict code format on links |
| M5 Insecure Communication | HTTPS/TLS only |
| M6 Inadequate Privacy Controls | No coordinates or location history on the server; Everyone = numbers and animals; data export and account deletion in the app |
| M7 Insufficient Binary Protections | Not relied on: the app holds nothing secret, and all checks are on the server. OTA code signing is a remaining risk |
| M8 Security Misconfiguration | Schema guards, Supabase advisors checked, master protected |
| M9 Insecure Data Storage | Wallet and GPS stay on the phone; login out of Android backups next install (#313) |
| M10 Insufficient Cryptography | bcrypt for passwords, SHA-256 for status-link tokens, cryptographic random codes; no home-made crypto |

### OWASP API Security Top 10 (2023)

| Risk | Campus Radar |
|---|---|
| API1 Broken Object Level Authorization | RLS on every row, also on photo files; attack tests call every function with another person's ids and try to download, list, link, replace and delete someone else's photo |
| API2 Broken Authentication | Supabase Auth, bcrypt, PKCE, forged-token attack tests |
| API3 Broken Object Property Level Authorization | Column allowlist for writes; Everyone rows carry only `avatar`; no function returns others' emails; friends may only download a photo, not link or list it |
| API4 Unrestricted Resource Consumption | Limits on feedback, groups, plans, invite guesses (#296); one photo per person, at most 200 KB |
| API5 Broken Function Level Authorization | Server-only functions not callable by users; nothing for `anon` |
| API6 Unrestricted Access to Sensitive Business Flows | Invite guessing limit; blocking only people you know (#304) |
| API7 Server Side Request Forgery | Calendar import only uses a fixed list of addresses |
| API8 Security Misconfiguration | Schema guards, empty `search_path`, private schema not exposed |
| API9 Improper Inventory Management | One API; signed-out visitors see an empty API description |
| API10 Unsafe Consumption of APIs | Calendar data is parsed as plain text and limited in size before saving |

## What Supabase's security advisor shows, and why

Supabase's dashboard has a security advisor that flags patterns worth a second look. On 15 December
2026 it listed three kinds of findings for the live project (counts after the clean-up in #358). All
three are deliberate:

| Advisor finding | Count | Why it stays |
|---|---|---|
| "Signed-in users can execute a SECURITY DEFINER function" | 51 | These functions *are* the app's API: `create_group()`, `send_friend_request()`, `rate_mensa_dish()` and so on. Each runs with the database owner's rights so it can check and write tables that apps can't touch directly, and each acts only for `auth.uid()`, the caller. Every one has an empty `search_path`, signed-out visitors can't call any of them (guard in `15_schema_guards.test.sql`), and the attack tests call each with someone else's ids. The other 45 of our 96 functions can't be called by apps at all |
| "RLS enabled, no policy" | 22 | Tables nobody may read or write directly (21 in the `private` schema, which the Data API doesn't expose, plus `feedback`). Row-level security without a policy means "deny everyone": a second lock behind the missing grants. Only the functions above reach them |
| "Leaked password protection disabled" | 1 | Supabase's own check needs the Pro plan. The app checks every new password against Pwned Passwords itself (only 5 hash characters leave the phone); a script that skips the app could still set a leaked password (see the remaining risks) |

## Found and fixed during this review (11 December 2026)

| # | Finding | Fix | Status |
|---|---|---|---|
| #291 | Email links carried a ready-to-use login | PKCE: link works only on the asking phone, once | In the app since 1.1.37, tested on a phone |
| #296 | No limits on feedback, groups, plans; unused `avatar_url` took 1 MB | Limits + CHECK constraints + new guard | Live since 11 Dec |
| #304 | Blocking any account id revealed its name (found by the attack tests) | Block only people you know | Live since 11 Dec |
| #306 | No tests from the outside | 20 attack tests in CI | Running on every change |
| #310 | Minimum password length 6 | 12 for new passwords | Live: app (1.1.40) and server setting |
| #311 | Actions by tag, server library "newest 2.x", no package signature check | Pinned by SHA / exact version, `npm audit signatures` | In CI; server version with the next function deploy |
| #313 | Android backups include the login | `allowBackup: false` | Next app install |

## Remaining risks

Nothing is perfectly secure. These are known and tracked, in rough order of importance.

| Risk | Why it remains | What would fix it |
|---|---|---|
| **Anyone can sign up** with any email, then see Everyone numbers and animals and guess codes at scale | Friends-only beta | Only TUHH accounts (#158, e.g. TUHH email or university sign-in) |
| **Everyone animals are persistent**, so someone watching over days could link an animal to a person by habit | Same animal every day for recognisability | Daily-changing animals, or Everyone only while you are at uni yourself |
| **Status is self-reported**: a modified app can claim "at uni" | The server can't see GPS by design (privacy) | Accepted; only affects the liar's own status |
| **Updates aren't code-signed**: whoever controls the Expo account could ship code to every phone | Code signing needs a paid Expo plan | Two-factor login on Expo, GitHub, Supabase, Apple, Google (maintainer); code signing later |
| **Single maintainer** (accounts, keys, releases) | Student project | Second admin and written handover when the university takes over |
| **Free Supabase plan**: no automatic backups, logs kept 1 day, no server-side leaked-password check (the app checks, a script could skip it) | Cost | Supabase Pro when the university is involved |
| **No two-factor login for users** | Not needed for friends | TOTP (available on the free plan) before staff use it |
| **Realtime "public access" still on**: someone could broadcast junk on public channels | Turning it off needs all features on private channels first | Move to private channels only, then turn it off |
| **Login session in app storage**, not the phone's secure hardware | Needs a new dependency | `expo-secure-store` with an encryption key (owner's OK) |
| **Lock-screen notifications** show names ("Lena is at uni") | Usefulness | Setting for hidden notification content |
| **No "remove member"**, and blocking doesn't hide you inside a shared group | Small trusted groups so far | Group admins, longer (8-character) codes |
| **Build-tool alerts**: moderate warnings in `minimatch`/`glob` used only while building | Fix needs an Expo downgrade | Accepted (never in the app); next Expo upgrade |
| **Email account compromise** lets someone reset the password | Email is the recovery method | User two-factor; university sign-in |
| **Photo files are trusted to be JPEGs**: Storage checks the declared type and size, not the content; a modified app could upload other bytes or a photo with its metadata | The server can't decode images on the free plan; the app itself always strips | Accepted: only the uploader's friends and groups can load it, and phones only draw it as an image; reports + removal by the maintainer |
| **Exact numbers can single someone out**: one person in a building on the map, a mood picked by one person | Exact counts were the owner's choice for the friends beta | A minimum of 3 before a number shows, for an official version (#159) |
| **Sign-in and report emails go through a free Gmail account**, which can't sign a processing contract (GDPR Art. 28) | Set up before the beta, at no cost | An email service with a processing contract, ideally with an app domain (#269) |
| **Tests run against the live database**: the maintainer's `preview` app and friends' `production` app share one Supabase project | No second project set up yet | A separate test project (#177) |
| **The old Shortcuts status links still answer on the server** for the few people who set one up for the retired web version | iPhone users without the app may still use them | Switch them off for everyone (#137); study spaces and the Mensa call were dropped (#358) |
| **Photos stay in friends' phone caches** after a friendship ends or a photo is removed, until the cache is cleared | Images are cached so the radar doesn't download them on every start | Accepted: they could have saved it while they were friends anyway |

## Glossary

- **API**: the door through which the app talks to the server. Here: Supabase's Data API.
- **RLS (row-level security)**: rules inside the database that decide, row by row, who may read or
  change it. Checked by the database, so a modified app can't skip them.
- **Database function / RPC**: a small program in the database the app can call; it checks who is
  calling before doing anything.
- **Publishable key**: a public id for the app; on its own it unlocks nothing.
- **Hash, bcrypt, SHA-256**: one-way fingerprints of data (see [Hashing](#hashing)).
- **PKCE**: a way to make email links useless to anyone except the phone that asked for them.
- **JWT / token**: the signed "I'm signed in as X" note the app sends with each request; the
  attack tests try forged ones.
- **Rate limit**: a cap on how often one account can do something.
- **pgTAP**: a test framework for PostgreSQL databases.
- **CI**: automatic checks on GitHub for every change.
- **Supply chain**: everything the app is built from (libraries, build tools).
- **OTA update**: an update that downloads inside the app, without the app store.
- **OWASP**: a non-profit whose Top 10 lists are the industry's standard checklists.
