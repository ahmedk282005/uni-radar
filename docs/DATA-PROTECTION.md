# Data protection: record of processing and impact assessment

> **Draft, 15 December 2026.** Written by Claude from the code, the migrations and the docs, for the
> controller to check, change and sign. Not legal advice, and not yet reviewed by a lawyer or a data
> protection officer. Tracked in #159. Keep it current: when data handling changes, update this file
> together with the privacy policy (`site/privacy.html`, `site/datenschutz.html`) and `docs/SPEC.md` §8.

Two documents a university's data protection officer asks for first:

1. a **record of processing activities** (GDPR Art. 30): what is processed, why, on what legal basis,
   who receives it and how long it is kept;
2. a **data protection impact assessment** (DPIA, GDPR Art. 35): the risks to the people using the
   app and what reduces them.

## 1. Controller and scope

| | |
|---|---|
| Controller | Ahmed Khamis Mohamed Khamis, contact through the app's mailbox (privacy policy, section 1). Campus Radar is a private, non-commercial student project, not run by TUHH |
| What this covers | The Campus Radar app for Android and iPhone (version 1.1.60), its Supabase backend in Frankfurt, the download page, and the services listed in section 3 |
| Who uses it | Students at TUHH, 16 or older (terms of use), in a friends-only beta since 4 December 2026 |
| Data protection officer | None appointed. See section 4.1: if a DPIA is required, German law asks for one |

## 2. Record of processing activities (Art. 30)

"Users" are people with a Campus Radar account. Everything is stored in Supabase (Frankfurt) unless
the row says otherwise.

| # | Processing | Purpose | Personal data | Legal basis | Who receives it | Kept for |
|---|---|---|---|---|---|---|
| 1 | Account and sign-in | Sign in, confirm the email, reset a lost password | Email, password hash (bcrypt), name, app language, accepted terms version and time | Art. 6(1)(b); terms record 6(1)(f) | Supabase; the sign-in emails pass through Gmail (section 3) | Until the account is deleted |
| 2 | Status on campus | Show your groups and friends whether you're at uni | Status (at uni / not / hidden), since when, last update, building letter (opt-in), note (≤ 40 characters), "free until" | Art. 6(1)(b) | Your groups and accepted friends; everyone else only counts | One row per person, overwritten; the note goes when you leave campus or at midnight |
| 3 | Groups, friends, blocks | Decide who may see whom | Group memberships, friendships and requests, personal friend code, blocks, who follows whose arrivals and who is kept out | Art. 6(1)(b) | Members of the same group; the two friends | Until left or removed; open requests 14 days; with the account |
| 4 | Everyone and campus numbers | Show how many people are at uni, people you don't know as animals | "Show me in Everyone" switch, animal avatar, building letter (counted, not shown) | Art. 6(1)(a), asked once in the app | Other users see only counts and animals, never a name, id or arrival time | Overwritten; with the account |
| 5 | Plans and events | Meet up; show who is going to campus events | Plan title, time, group, answers; "I'm going" | Art. 6(1)(b) | Plans: the group. Going: your groups and friends by name, everyone else a number | Plans an hour after their time; "going" a day after the event |
| 6 | Notifications | Plans, arrivals, pings and friend requests as push messages | Push token, platform, language; records that each notification went out once; number of missed pings | Art. 6(1)(a), switched on per phone | Expo (US), Google FCM, Apple APNs (section 3) | Token until notifications go off; records an hour (pings) to 14 days (friend requests); missed pings 30 days |
| 7 | Profile photos | Recognise friends on the radar | One JPEG (≤ 200 KB, metadata stripped on the phone), when it changed | Art. 6(1)(a) | Your groups and friends, not across a block | Until removed or the account is deleted |
| 8 | Campus life | Campus mood, Mensa ratings, "I'm here" taps | Today's mood with the day; today's dish ratings; taps only as one daily total (no user) | Art. 6(1)(b) | Everyone else sees counts and averages only | Mood: today only. Ratings: folded into anonymous totals per dish within about an hour after the day ends |
| 9 | Reports and feedback | Keep the app safe; improve it | Reporter, reported person or plan, reason, optional words, a copy of what was shown; feedback text with or without the account | Art. 6(1)(f) | The developer; each report is also emailed to the app's mailbox (Gmail) | Reports 90 days; named feedback until the account is deleted |
| 10 | Security limits | Stop code guessing and spam | Wrong group and friend codes with time; counts of feedback, groups and plans per account | Art. 6(1)(f) | Nobody | One day (a nightly clean-up is waiting for #358) |
| 11 | Usage numbers | Know whether the app is useful | Last day the app was opened, last day at uni; daily totals without ids | Art. 6(1)(f) | The totals may be shown to others, such as TUHH | Dates overwritten; totals anonymous, kept |
| 12 | Old Shortcuts links | Set a status from an iPhone automation (retired web version) | A hash of the person's link, when it was made | Art. 6(1)(b) | Nobody | Until switched off for everyone (#137) |
| 13 | Backups | Undo a mistake | A full copy of the database | Art. 6(1)(f) | The developer's own computer | 30 days |
| 14 | Download and policy pages | Let people install the app | IP address in GitHub's logs | Art. 6(1)(f) | GitHub (US) | GitHub's own rules |

**On the phone only** (the developer's code runs there, but nothing of it reaches the server): the GPS
position (compared with the campus circles and building outlines, then forgotten), the detection log
(times and events, no positions), the Wallet (library card number, enrollment certificate), the TUNE
feed link and messages, the parked timetable, and app settings.

## 3. Services that process data for the app (Art. 28) and transfers

| Service | What it does | Where | Contract and transfer basis | To do |
|---|---|---|---|---|
| Supabase | Database, sign-in, photo storage, server functions | Frankfurt (AWS eu-central-1); support access from outside the EU possible | Supabase's data processing agreement with the EU standard contractual clauses | Confirm it is accepted for this organisation in the Supabase dashboard |
| Expo (650 Industries) | Over-the-air updates; relays push messages to Google and Apple | USA | [Self-certified under the EU-US Data Privacy Framework](https://expo.dev/changelog/2024-12-17-dpf-replaces-privacy-shield) | Check whether Expo offers a processing agreement on the free plan |
| Google Firebase Cloud Messaging | Delivers push messages to Android phones | Worldwide | Google's Firebase terms | |
| Apple (APNs, TestFlight) | Delivers push messages to iPhones; distributes the test app | Worldwide | Apple's developer terms | |
| Gmail (free account) | Sends sign-in and password-reset emails; receives report emails | Worldwide | **None possible**: Google's processing terms cover paid Workspace accounts, [not personal use of free Gmail](https://support.google.com/google-workspace-individual/answer/10757067?hl=en-GB) | Move to a sender with a processing contract (#269) |
| GitHub | Hosts the download page, the privacy pages and the APK | USA | GitHub's terms | |

Not processors (they receive no personal data from the app, only an IP address or a 5-character
hash prefix): OpenMensa (menu, loaded by the phone), Have I Been Pwned (password check), TUNE
(loaded by the phone with the student's own link), the AStA's and TUHH's public calendars (loaded by
the server).

## 4. Impact assessment (Art. 35)

### 4.1 Is one required?

Probably yes. The European data protection board's guidance (WP248) expects a DPIA when two or more of
its nine criteria apply. Three apply here: **systematic monitoring** (the phone checks in the
background whether the person is on campus), **data of a highly personal nature** (where someone is),
and **innovative use of technology** (geofencing that reports a status instead of a position). The
scale is still small (a friends beta), which is the main argument against.

What follows in Germany: a non-public controller whose processing needs a DPIA must appoint a data
protection officer regardless of headcount ([§ 38(1) BDSG](https://www.gesetze-im-internet.de/bdsg_2018/__38.html)).
If TUHH offered the app officially, TUHH would normally become the controller, with its own data
protection officer and procedures. **Open question for a lawyer or TUHH's data protection officer.**

### 4.2 How it works, in short

The phone watches two circles around the campus (300 m and 450 m). Crossing into the inner one makes it
send "at uni", leaving the outer one "not at uni". Optionally it takes one position reading on campus,
matches it to the building outlines stored in the app, and sends only the building's letter. The
server stores one status row per person, overwritten each time; database rules (row-level security)
let only the person's groups and accepted friends read it. Details: `docs/ARCHITECTURE.md`.

### 4.3 Necessity and proportionality

- **Purpose limited to one question:** "who of my friends is at uni right now?", answered without
  anyone typing a message.
- **Data minimisation by design:** a status instead of a position; the building only if the person
  turns it on; no history; notes gone at midnight; plans gone an hour after their time; ratings
  anonymised after the day; strangers get counts and animals only.
- **Accuracy:** a status older than 12 hours is shown as "Unknown", and the terms say a status is a
  hint, not a fact.
- **Storage limitation:** every kind of data has a deletion rule (section 2). Gaps: wrong-code records
  and old moods are deleted only when someone saves again; a nightly job is ready but not live (#358).
- **People's rights in the app:** access and portability ("Download my data", one JSON file), erasure
  ("Delete account", immediate), rectification (name, photo), withdrawal of consent (switches for
  Everyone, notifications, building, photo), objection (by email). Ghost mode stops all sharing at once.
- **Transparency:** privacy policy in German and English, linked at sign-up and in Settings; short
  explanations next to every switch that decides who learns something; Everyone is asked once.

### 4.4 Risks and measures

Likelihood and severity: low / medium / high, judged for the current friends beta.

| Risk to people | Likelihood | Severity | Measures in place | Remaining |
|---|---|---|---|---|
| Someone follows or stalks a person using their status and building | Low | High | Only accepted friends and group members see it; ghost mode; building opt-in; no history; block; arrival alerts only if the followed person allows them and can exclude people | Medium: a group member with bad intent still sees the current status |
| Pressure to share or attendance checks (lecturer, employer, partner) | Medium | Medium | Terms forbid using the app to check attendance; ghost mode; no history, so the server can't answer "was X there on Monday?" | Medium: social pressure can't be prevented by technology |
| People in Everyone recognised through small numbers or persistent animals | Medium | Medium | No names, ids or arrival times for strangers; ghost mode and the Everyone switch | Medium: for an official version, a minimum count of 3 and daily-changing animals (#159) |
| People counted in Everyone before they agreed | Medium | Low | The app asks once on first open | The server counts accounts that haven't answered yet (default on). Consent must be an active choice, so for an official version the default should be off until the answer reaches the server (#159) |
| A database breach | Low | Medium | Row-level security on every table, 742 database tests and 28 attack tests on every change, no coordinates or history stored | Low: a breach shows current statuses, not movements |
| Account takeover | Low | Medium | Passwords of 12+ characters, leaked-password check, email links bound to the phone that asked (PKCE) | Medium-low: no two-factor sign-in for users |
| A stranger joins a group through a leaked invite code | Low | Medium | Codes can be renewed; 10 wrong codes an hour; members listed on the group page | Medium: no "remove member" yet |
| Data reaches countries outside the EU | High | Low | Push messages contain names and "is at uni", never a place; Expo is DPF-certified | Medium until the sign-in and report emails leave free Gmail (#269) |
| Wrong status ("at uni" from a home near campus) | Medium | Low | Two circles against flicker; 12-hour rule; ghost mode; the terms call a status a hint | Low |
| Users under 16 | Low | Medium | Terms require 16+ | Low: no age check |
| A mistake by the single maintainer | Medium | Medium | Database copy before every change; tests in CI; changes reach the maintainer's phone first | Medium: tests run against the live database (#177) |

### 4.5 Still to do before an official version

- [ ] Decide whether a DPIA and a data protection officer are required (section 4.1), or hand the controller role to the university.
- [ ] Sign-in and report emails through a service with a processing contract (#269).
- [ ] Nightly clean-up of overdue records and removal of retired features (#358); retire the Shortcuts links (#137).
- [ ] Everyone off until the person's answer reaches the server; a minimum count of 3 (#159).
- [ ] Only TUHH members in Everyone (#158).
- [ ] A separate test database (#177).
- [ ] Accessibility check and statement (#157).
- [ ] Confirm Supabase's processing agreement; check Expo's.
- [ ] Impressum decision (#270).

### 4.6 Sign-off

| | Name | Date |
|---|---|---|
| Controller | | |
| Data protection officer's opinion (Art. 35(2)) | | |
| Next review | Whenever data handling changes, and before an official version | |
