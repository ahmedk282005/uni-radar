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
- DE keywords: `TUHH,Campus,Uni,Freunde,Mensa,Lernraum,Hamburg,Harburg,Studenten,Pläne,Vorlesung,Bibliothek`

## Full description

### English

Is anyone at uni? Campus Radar answers that for TUHH students, without anyone typing a message.

Your phone notices when you arrive on the TUHH campus and when you leave. Your friends see "at uni" (and, if you like, the building), and you see them. That's it: no map with your position, no location history, no tracking.

• Radar: your friends and groups who are on campus right now, plus how many other students are here
• Groups and friends: join with an invite code or QR, or add a single friend
• Plans: "Mensa at 12:30?" with one tap, and everyone answers "I'm in" or "Not today"
• Mensa: today's menu and ratings
• Campus: AStA and TUHH events, study spaces and how full they are
• Wallet: your library card barcode and enrollment certificate, stored only on your phone
• Ghost mode: hide whenever you want
• German and English

Privacy first: your GPS position never leaves your phone. The server only learns "at uni" or "not at uni", and the building if you choose to share it. One status per person, overwritten each time, no history.

Campus Radar is made by a TUHH student and is free, with no ads.

### Deutsch

Ist jemand an der Uni? Campus Radar beantwortet das für TUHH-Studierende, ohne dass jemand eine Nachricht tippen muss.

Dein Handy merkt, wenn du am TUHH-Campus ankommst und wenn du gehst. Deine Freunde sehen „an der Uni“ (und, wenn du willst, das Gebäude), und du siehst sie. Mehr nicht: keine Karte mit deiner Position, kein Standortverlauf, kein Tracking.

• Radar: deine Freunde und Gruppen, die gerade auf dem Campus sind, und wie viele andere Studierende da sind
• Gruppen und Freunde: mit Einladungscode oder QR beitreten oder einzelne Freunde hinzufügen
• Pläne: „Mensa um 12:30?“ mit einem Tipp, alle antworten mit „Bin dabei“ oder „Heute nicht“
• Mensa: der Speiseplan von heute und Bewertungen
• Campus: Events von AStA und TUHH, Lernräume und wie voll sie sind
• Wallet: Barcode deines Bibliotheksausweises und deine Immatrikulationsbescheinigung, nur auf deinem Handy gespeichert
• Geistermodus: unsichtbar, wann immer du willst
• Deutsch und Englisch

Datenschutz zuerst: Deine GPS-Position verlässt nie dein Handy. Der Server erfährt nur „an der Uni“ oder „nicht an der Uni“, und das Gebäude, wenn du es teilen willst. Ein Status pro Person, jedes Mal überschrieben, kein Verlauf.

Campus Radar wird von einem TUHH-Studenten gemacht und ist kostenlos, ohne Werbung.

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
| App activity → Other user-generated content | Yes (Mensa star ratings, study space reports, "I'm going") | App functionality | Yes |
| Device or other IDs | Yes (push token, only if notifications are on) | App functionality | Yes |
| Photos, files, contacts, health, financial, browsing | No | | |

Library card and enrollment certificate stay on the phone: not collected.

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
- Signing: friends' APKs are signed with the EAS key. If Play signs with a different key, a Play install can't update over an APK install (Android refuses a different signature), so friends would uninstall the APK first and add their Wallet items again. Decide on Play App Signing before the first upload (#178).
