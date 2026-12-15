# Store listings: Google Play and the App Store (#178)

Texts and form answers for both stores, kept here so they change together with the app. The
answers must match `site/privacy.html`; when data handling changes, update all three. Nothing
here is legal advice.

## Shared facts

| Field | Value |
|---|---|
| App name | Campus Radar |
| Developer name | Campus Radar |
| Category | Social (Play) · Social Networking (App Store) |
| Contact email | the app mailbox (as in the privacy policy) |
| Privacy policy | https://ahmedk282005.github.io/uni-radar/privacy.html (German: `datenschutz.html`) |
| Terms of use | https://ahmedk282005.github.io/uni-radar/terms.html (German: `nutzungsbedingungen.html`); also say it in the full description ("Terms of use: …"). Apple: App Store Connect has no separate field, so put the link in the description or the EULA field (the "Custom EULA" option) |
| Website / support URL | https://ahmedk282005.github.io/uni-radar/ |
| Ads | none · In-app purchases: none · Price: free |
| Languages | English (default), German |
| Countries | Germany to start (the app only knows the TUHH campus) |
| Age | 16+ (see the terms, #174); content rating: no violence, no gambling, user-generated content (names, notes, plans) with report and block |

## Short description (Play, max. 80 characters)

- EN: `See which friends are on the TUHH campus right now, without sharing your location.` (79)
- DE: `Sieh, welche Freunde gerade am TUHH-Campus sind, ohne deinen Standort zu teilen.` (79)

## App Store subtitle (max. 30) and keywords (max. 100)

- EN subtitle: `Who's at uni right now` · DE: `Wer ist gerade an der Uni`
- EN keywords: `TUHH,campus,uni,friends,Mensa,study,Hamburg,Harburg,students,plans,lecture,library,meet`
- DE keywords: `TUHH,Campus,Uni,Freunde,Mensa,Karte,Hamburg,Harburg,Studenten,Pläne,Vorlesung,Bibliothek`

## Full description

### English

Is anyone at uni? Campus Radar answers that for TUHH students, without anyone typing a message.

Your phone notices when you arrive on the TUHH campus and when you leave. Your friends see "at uni" (and, if you like, the building), and you see them. That's it: no map with your position, no location history, no tracking.

• Radar: your friends and groups who are on campus right now, plus how many other students are here
• Groups and friends: join with an invite code or QR, or add a single friend
• Plans: "Mensa at 12:30?" with one tap, and everyone answers "I'm in" or "Not today"
• Mensa: today's menu and ratings
• Campus: AStA and TUHH events, the Mensa, a map with how many people are in each building
• Wallet: your library card barcode and enrollment certificate, stored only on your phone
• Ghost mode: hide whenever you want
• German and English

Privacy first: your GPS position never leaves your phone. The server only learns "at uni" or "not at uni", and the building if you choose to share it. One status per person, overwritten each time, no history.

Campus Radar is an independent student project, not an official TUHH app. It is free, with no ads.

### Deutsch

Ist jemand an der Uni? Campus Radar beantwortet das für TUHH-Studierende, ohne dass jemand eine Nachricht tippen muss.

Dein Handy merkt, wenn du am TUHH-Campus ankommst und wenn du gehst. Deine Freunde sehen „an der Uni“ (und, wenn du willst, das Gebäude), und du siehst sie. Mehr nicht: keine Karte mit deiner Position, kein Standortverlauf, kein Tracking.

• Radar: deine Freunde und Gruppen, die gerade auf dem Campus sind, und wie viele andere Studierende da sind
• Gruppen und Freunde: mit Einladungscode oder QR beitreten oder einzelne Freunde hinzufügen
• Pläne: „Mensa um 12:30?“ mit einem Tipp, alle antworten mit „Bin dabei“ oder „Heute nicht“
• Mensa: der Speiseplan von heute und Bewertungen
• Campus: Events von AStA und TUHH, die Mensa, eine Karte mit der Zahl der Leute pro Gebäude
• Wallet: Barcode deines Bibliotheksausweises und deine Immatrikulationsbescheinigung, nur auf deinem Handy gespeichert
• Geistermodus: unsichtbar, wann immer du willst
• Deutsch und Englisch

Datenschutz zuerst: Deine GPS-Position verlässt nie dein Handy. Der Server erfährt nur „an der Uni“ oder „nicht an der Uni“, und das Gebäude, wenn du es teilen willst. Ein Status pro Person, jedes Mal überschrieben, kein Verlauf.

Campus Radar ist ein unabhängiges Projekt eines TUHH-Studenten, keine offizielle App der TUHH. Kostenlos und ohne Werbung.

## Google Play: Data safety form

Data is encrypted in transit (HTTPS). Users can delete their account in the app (Settings → Account → Delete account) and request deletion by email. Account-deletion URL for the Data safety form: https://ahmedk282005.github.io/uni-radar/privacy.html#delete-account (German: datenschutz.html#konto-loeschen). No data is shared with third parties in Play's sense (processors acting for us, such as Supabase and Expo, don't count as sharing).

| Data type (Play's names) | Collected | Why (Play's purposes) | Optional? |
|---|---|---|---|
| Location → Approximate location | Yes: "at uni"/"not at uni" and, if turned on, the campus building. Precise GPS stays on the phone (not collected) | App functionality | Yes (automatic detection can be off) |
| Personal info → Email address | Yes | Account management | No |
| Personal info → Name | Yes (display name) | App functionality | No |
| Personal info → User IDs | Yes (account id) | App functionality, account management | No |
| Messages → Other in-app messages | Yes (notes, plan titles, feedback, reports) | App functionality | Yes |
| App activity → App interactions | Yes (last day the app was opened, for anonymous daily totals) | Analytics | No |
| App activity → Other user-generated content | Yes (Mensa star ratings, campus mood, "I'm going") | App functionality | Yes |
| Device or other IDs | Yes (push token, only if notifications are on) | App functionality | Yes |
| Photos and videos → Photos | Yes (optional profile photo, stored on the server; Settings → Remove photo deletes it) | App functionality | Yes |
| Files, contacts, health, financial, browsing, videos | No | | |

Library card and enrollment certificate stay on the phone: not collected.

## Google Play Console: what was declared (Dec 14, 2026)

The record of what is saved in Play Console, so it can be checked and kept in step with the app. Change this
section whenever a declaration changes there.

**Account and app**
- Developer account: personal, declared **non-trader** (DECISIONS.md); app created as **free**, category Social.
- Declarations accepted when creating the app: Developer Programme Policies, Play app signing Terms of
  Service, US export laws (standard HTTPS encryption only).
- Automatic protection (installer check): **turned off**, so the GitHub APK and the Play version can live side
  by side without the app sending people to Play.

**App signing**
- Play signs with **the same key as the GitHub APK** (EAS default Android keystore), uploaded encrypted with
  PEPK ("Provide a copy of your app signing key"). Upload key = the same key, so EAS builds upload as they are.
- App signing key certificate: SHA-1 `BA:7F:77:AC:8C:60:CA:58:CA:3B:00:B1:97:E9:B6:8B:70:F0:F0:9F`,
  SHA-256 `13:22:DC:53:15:BE:0E:5C:A3:66:97:B7:4F:93:D8:31:99:30:41:D5:A5:C3:F0:DD:05:DB:58:E5:E4:F8:D7:AE`
  (public fingerprints; Play Console → App signing must show these). APK users can move to Play without
  uninstalling.
- The keystore copy and the encrypted zip stay on the owner's Mac (`~/campus-radar-keys/`), never in Git.

**First release**
- Internal testing track, draft release `9 (1.1.52)`: EAS build `9fa107a5-f0c7-45e0-9743-5974a9cec6a0`,
  Android fingerprint `fac99086…`, API 24+, target SDK 36, arm64-v8a only. Not rolled out yet.

**App content (Policy → App content)**, each answer with the reason and where to check it
| Declaration | Answer | Why / proof | Status |
|---|---|---|---|
| Privacy policy | https://ahmedk282005.github.io/uni-radar/privacy.html | The policy already covers this app's data (`site/privacy.html`); public, HTTPS, no login, an HTML page as Play requires. | Saved |
| Ads | No ads | No ad SDK in `package.json` (no AdMob, no Facebook Audience, no ad network); the app shows no ads anywhere. | Saved |
| Advertising ID | No | The built bundle's manifest (build 9) has no `com.google.android.gms.permission.AD_ID` and no ads/analytics SDK that would read it; checked with `strings` on `base/manifest/AndroidManifest.xml`. | Saved |
| Government apps | No | Private student project; not made by or for TUHH or any authority. | Saved |
| Financial features | None | No payments, banking, loans, crypto or money features; the app is free with no in-app purchases. | Saved |
| Health apps | None | No health, fitness or medical features; location is only used for "at uni". | Saved |
| Data safety | See the table above and the notes below | Each row is backed by code, see "Data safety: proof per row". | Filled in; Play submits it once Target audience is done |
| Content rating (IARC) | Done Dec 15 (owner OK'd the IARC terms). Contact: the app mailbox. Category: Social or communication → **Communication** (people already known, small groups). Shares precise location with others: **No**. Digital purchases: **No**. Block users/content: **Yes**. Report users/content: **Yes**. Chat moderation: **No**. Interactions limited to invited friends: **Yes**. Resulting ratings: USK all ages (Germany), PEGI Parental guidance (Europe), ESRB Everyone, ClassInd all ages, IARC generic 12+; all with "Users interact" | Communication: friends and groups join by invite link/code, and Everyone only shows anonymous numbers. Location: only "at uni" and the campus building leave the phone, never coordinates (privacy rule 1), so not "current and precise". Block and report: `src/features/safety/`. No moderation team or automatic filter, so "chat moderation" is No; reports go to the developer. Invited only: there is no public profile, search or messaging with strangers. | Saved |
| Sign-in details | Not started: needs a demo account for Google's reviewers (owner types the password) | The app can't be used without signing in (`src/features/auth/auth-api.ts`), so reviewers need a login. | Open (owner) |
| Target audience | Not started (locked until Sign-in details): 16+ (16–17 and 18+), not for children | The terms say 16 or older (GDPR Art. 8 in Germany, DECISIONS.md "Terms of use at sign-up"); the app is for university students. | Open |
| Sensitive permissions (background location) | Not shown yet; comes with the first release review, see below | Background location is needed for automatic campus detection, see "background location declaration". | Open (owner video) |

**Other answers in the Data safety form, and why**
- *Collects or shares required data types: Yes.* The app has accounts and a server (Supabase), see the table.
- *Encrypted in transit: Yes.* The app only talks to Supabase and Expo over HTTPS (the Supabase project URL in `EXPO_PUBLIC_SUPABASE_URL` is `https://`; Expo push and updates are HTTPS too).
- *Account creation: username and password.* Sign-up and sign-in are email + password (`signUp` / `signInWithPassword` in `src/features/auth/auth-api.ts`); no Google/Apple sign-in.
- *Delete account URL:* `privacy.html#delete-account`, the section that explains deleting with and without the app (#340).
- *Optional "delete some data without deleting the account" question:* left empty (optional). People can remove their photo, notes and plans in the app, but Play would want another web page for it.
- *Data shared with third parties: No.* Supabase (database) and Expo (push delivery) only process data on our behalf, which Play does not count as sharing.

**Data safety: proof per row**
- Approximate location: only "at uni"/"not at uni" and the building are written to the one `presence` row (`src/features/geofence/sync-presence.ts`); GPS coordinates never leave the phone (privacy rule 1). Optional: detection can be off and ghost mode stops updates.
- Name, user IDs: display name and account id in `profiles`, needed to show friends who is who. Required.
- Email address: the login (`src/features/auth/auth-api.ts`). Required, account management.
- Other in-app messages: notes, plan titles, feedback and reports (`src/features/presence`, `plans`, `feedback`, `safety`). Optional.
- Photos: optional profile photo, shrunk and stripped of metadata before upload (`src/features/photos/`). Optional.
- App interactions: the day the app was last opened, for anonymous daily totals (`note_app_open` in `src/features/usage/usage-api.ts`). Required (it happens on every open), analytics.
- Other user-generated content: Mensa ratings, study space reports, "I'm going". Optional. (Study spaces left the app on Dec 11 and campus mood is missing here: next time the form is edited, say "Mensa ratings, campus mood, I'm going".)
- Device or other IDs: the Expo push token, only when notifications are on (`src/features/notifications/push-registration.ts`). Optional.
- Not collected: precise location, contacts, files, health, financial info, browsing history; the Wallet's library card, enrollment certificate and TUNE link stay on the phone.

Permissions in the bundle worth knowing for Play's review: `ACCESS_BACKGROUND_LOCATION` (declaration below),
`CAMERA`, `READ/WRITE_EXTERNAL_STORAGE`, `SYSTEM_ALERT_WINDOW`, `FOREGROUND_SERVICE`, `POST_NOTIFICATIONS`.

## Google Play: background location declaration

Play asks apps with `ACCESS_BACKGROUND_LOCATION` why they need it, with a short video.

- **Feature:** Automatic campus detection: the app tells friends when the user arrives at or leaves the TUHH campus, without the app being open.
- **Why background:** arriving and leaving happen while the phone is in a pocket; the app uses Android geofences around the campus, evaluated on the device; only "at uni"/"not at uni" leaves the phone.
- **User control:** opt-in during setup with an explanation screen; can be turned off in Settings → Location; ghost mode stops all updates.
- **Video script (30-60 s, owner records on his phone):** 1) open Settings → Automatic detection, show the explanation screen, 2) grant "Allow all the time", 3) show the radar with "At uni", 4) show Settings → Ghost mode and turning detection off.

## App Store: privacy labels ("App Privacy")

- Data linked to the user: Contact info (email), Identifiers (user id), Location (coarse location: at uni + building), User content (notes, plans, feedback, reports, ratings), Usage data (product interaction: last open day).
- Data not linked to the user: none beyond the above. Tracking: **No** (no data used for tracking across apps).

## App Review notes (App Store) and demo account

- Demo account: a test account in a test group with a second test person who is "at uni", so the radar isn't empty. Created before submitting; its email and password go only into App Store Connect, never into this repo.
- Notes: "Campus Radar detects arrival on the TUHH campus in Hamburg, Germany (geofence on the device). Outside Hamburg the reviewer sees friends' statuses but not their own automatic status; the status can be set by hand by tapping your circle on the radar. Location ('Always') is only used for the campus geofence; coordinates never leave the device."

## Builds

- Play wants an Android App Bundle: `eas build --platform android --profile play` (same `production` update channel, so OTA updates reach Play installs too).
- Upload: `eas submit --platform android --profile play` (closed testing track first, see #178), once the Play account and its service account key exist.
- Signing: friends' APKs are signed with the EAS key. If Play signs with a different key, a Play install can't update over an APK install (Android refuses a different signature), so friends would uninstall the APK first and add their Wallet items again. Decided (Dec 14): Play uses the same key as the APK, see "what was declared" above.
