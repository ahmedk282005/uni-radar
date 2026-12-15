# Campus Radar — MVP Spec

> Started in October 2026 as the MVP spec and kept up to date with the app since (1.1.60, December 2026).
> Owner: Ahmed. Why each choice was made: `docs/DECISIONS.md`.

## 1. Problem

My friends and I ask each other every day whether we're at uni. It's repetitive, and people often forget to answer. We want to see at a glance who is on the TUHH campus, and roughly where, without anyone having to type anything.

## 2. Goal

A mobile app (iOS + Android) that **automatically** detects when a friend arrives at or leaves the TUHH campus and shows the friend group who is at uni right now and approximately where.

**Success for the MVP:** my friend group (mixed iPhone/Android) uses it for two weeks and stops asking "bist du an der Uni?" in the group chat.

## 3. Non-goals (for the MVP)

- Live map with exact positions (the campus map, F8, shows how many people are in each building, never where one person is)
- Location history or statistics
- Public profiles or finding strangers (Everyone, F8, shows people you don't know only as numbers and anonymous avatars)
- Chat (we already have WhatsApp)
- Support for universities other than TUHH

## 4. Users

- A small private friend group (5–20 people), TUHH students
- Mix of iPhone and Android
- Everyone joins voluntarily via an invite code

## 5. MVP features

### F1 — Sign up and join a group
- Sign up with email + password (Supabase Auth), confirmed by a link in an email; accept the terms of use (#174)
- Set display name and, optionally, a profile photo (#321): friends recognise you on the radar at
  a glance. Seen by exactly the people who see your name (your groups and friends), never by
  strangers (Everyone keeps your animal) or across a block; no photo = your initials. Added,
  changed or removed in Settings → Profile; the app suggests it once. The phone makes a 512 px
  square JPEG and strips everything but the picture (EXIF with GPS, XMP, …) before upload
- Create a group → get a short invite code; or join with a code
- One-to-one friends (milestone 6): send a request with someone's personal friend code (link or QR, never a search by name), or by tapping them on a group page ("Add friend", only people you share a group with); once they accept, you see each other like in a group of two. "Not now" looks unanswered to the sender until the request expires after 14 days; either side can remove the other at any time
- **Done when:** two test accounts are in the same group and see each other

### F2 — Automatic campus detection (core feature)
- On entering the campus geofence → status becomes **"At uni"** with timestamp
- On leaving → status becomes **"Not at uni"**
- Works with the app closed / in the background
- **Done when:** walking onto campus with the app closed updates my status on a friend's phone within ~2 minutes, on both an iPhone and an Android phone

### F3 — Who's at uni (main screen: the radar)
- Who is at uni, the answer first: "10 people at uni". One switch at the top, from wide to close
  (#126; one row since #300): **Everyone** (your groups and friends by name plus everyone else at
  TUHH as avatars, F8), **Friends** (mutual friends only) and **Groups** (everyone from your
  groups). No numbers in the switch (the headline has the number) and no second row. On Groups
  with two or more groups, one small **"All groups ▾"** button under the switch picks a single
  group for the radar, the number and the list (owner, Dec 11). All three are always there, and the app always opens on Everyone.
  A person in two groups, or a friend who is also in one of your groups, is counted once. Friends
  without any friends, or Groups without a group, show a card with a button to the Groups tab
  instead of a list
- **Order on the radar** (#300, calm and in this order): the switch, the big number and the round
  radar with your line under it, all on one teal panel ("Sonar", owner's pick Dec 11), a warning if automatic detection is paused, friend requests, plans, an
  event your people are going to today, "At uni now", the campus card, and at the end **at most
  one prompt** (turn on detection, then notifications, then "Show my building", then feedback);
  the next appears once that one is answered
- "At uni now": latest arrival first, the name, a short line with the building ("Mensa (I)") only
  for people who share it, a green "just arrived" tag (first 15 minutes) beside the building, and
  their note. No "At uni" line (the heading says it, #202). No arrival time, date or group names (#127):
  since when someone is here is on the group page. Only people at uni are on the radar (on every
  chip); who is in a group is on the Groups tab
- **The teal panel** ("Sonar", Dec 11): the switch, the number and the radar sit on deep teal that
  glows turquoise behind the radar, edge to edge and under the status bar (white clock while it's
  there), with rounded bottom corners; white rings, white-rimmed faces. The sweep is one smooth
  picture (a bright leading edge with a long afterglow, `assets/radar/sweep.png`), turning slowly
  while someone is here. The number comes first in big ("34" over "people at uni right now");
  with nobody there it says "Nobody at uni yet" instead of a 0. "I'm here" is a white round button in the panel's bottom-right corner, the tap counter
  in its top-right
- At the top a round radar: you in the middle, ringed in your status colour; tapping your circle
  opens a sheet with At uni / Not at uni / Ghost mode and your note. Friends at uni (in the
  current chip) sit on the rings, evenly spaced by order of arrival, never by where they are; more
  than six → "+3". Under it one line about you ("You: at uni · Mensa (I) · tap
  your circle to change", or "· tap to add a note" while at uni without a note). A slow sweep while someone is here. Friends who arrive pop up, those who leave shrink away and
  the others move along the rings to their new places; rows in "At uni now", plans and a group's
  member list fade in and out while the rest slides (#66). No motion at all with Reduce Motion /
  "Remove animations"
- **"I'm free"** (#221): in your status sheet while at uni, one tap on 30 min / 1 hour / 2 hours.
  Friends see "free till 13:30" on your row (it replaces "just arrived") and a small cup on your
  face on the radar; your own line says "You: free till 13:30". Ends by itself, with "Not free
  anymore", or on leaving campus / going ghost. People in Everyone never see it
- **Notes** (≤ 40 characters) only while at uni: deleted on leaving campus or going ghost, and
  hidden after midnight
- **Plans** ("Mensa in 20 min"): right under the radar's panel, before "At uni now", so they're
  seen without scrolling (#300); two or more slide sideways, the next one peeking in (Dec 11), started from "+ New plan" in the Plans heading (the only plan
  button), posted to one group (picked when posting), one short card each: time, title, who
  asked and who's in (and the group, with two or more), "I'm in" / "Not today"; Share, Report and
  (your own plan) Call off are behind "⋯". With no plans, one quiet line instead of a card.
  Plans are gone an hour after their time. The rest of the group gets a notification ("Jonas asked: Mensa
  at 12:30", phones with notifications on) with the same two buttons, which answer without
  opening the app (#24). **Share** on a plan (#225, any member) sends "Mensa at 12:30, come
  along!" with a link and the group's invite code through the phone's share menu, in the
  sender's language. The link opens a small page with the plan's title and time (never who's in)
  and "Open in Campus Radar"; in the app, "Join this group?" then shows the plan, or "You're
  already in …" with "Show plan". A plan that's over makes it a plain invite
- **Campus number** (#100) on the campus card after "At uni now" (#300): "CAMPUS RIGHT NOW · 37
  Campus Radar users at TUHH", everyone at uni who uses the app, not just your friends, nobody named. The exact number
  (owner's pick, also when it's small), "Nobody on campus yet" for 0. Never counts ghost
  mode or a stale status; everyone else is counted unless they turn off "Show me in Everyone"
  (Settings → Privacy, on by default; "Count me on campus" before #122). The app asks once, over the
  radar: "Show you in Everyone?", recommending yes (#159). Refreshed with the radar and every 2 minutes while it's
  open; no history. No ⓘ since #300: the line says what it counts
- **"I'm here" floats** (#282, owner's idea): a round "🦊 I'm here" button at the radar's bottom-right
  corner (#300: on the campus card at the bottom nobody found it); every tap floats your avatar up from
  it on every phone watching the radar, live, like live-stream reactions. Always shown; away from uni
  (or with "Show me in Everyone" off) it is dimmed and a tap says why. Tap as often as you like. Anyone signed in sees floats; only people at uni
  (not ghost, "Show me in Everyone" on) can send, checked by the database. Realtime Broadcast:
  nothing stored. A float is just an avatar and a tap count; phones bundle taps (≤ 5 per 400 ms)
  and draw ≤ 24 at once. "Less motion" shows them without rising
- **Tap counter** (owner, Dec 11): at the radar's top-right, where the floats rise to, how often
  everyone has tapped "I'm here" today ("12,345 taps"; starts again from 0 at midnight Berlin time), climbing live as floats go by, with a bar
  towards the next goal; goals get bigger (100, 250, 500, 1,000, 2,500, …) and passing one while
  you watch shows "🎉 10,000!" with a buzz. The server keeps only today's running total (no user
  id, nothing about who tapped); the same people who may send floats may add, ≤ 5 taps per call,
  and at most 3,000 taps a minute from everyone together count
- **Campus mood** (#283): "Today's mood" on the campus card, six slim emoji pills (☕ 📚 😵 😴 🎉 😎)
  with today's count next to each; tap one to pick it, tap again to take it back. One row per person, today only,
  numbers only; only people in Everyone are counted
- **Early bird** (#284): until noon, whoever has been at uni the longest today, counting only
  arrivals from 07:00 (owner, Dec 14; not ghost, in Everyone) gets a 🌅 on their radar face and "🌅 Lena was here first today" on the campus card, but only
  for themselves and their groups and friends (strangers never learn arrival order). Worked out
  from `status_since`, nothing stored; if they leave, the next-longest takes over
- ~~**Mensa call** (#285)~~: removed from the app on Dec 11 (#294, owner: the Mensa page was too
  crowded). The database part (`private.mensa_calls`) is still live until a cleanup migration
- **Glowing buildings** (#286): busy buildings on the campus map glow, the busiest strongest,
  following the map's own numbers (floats carry no building)
- Updates live (Supabase Realtime), pull-to-refresh as fallback
- **Done when:** a status change appears on another device without restarting the app

### F3b — Notifications (milestone 4, Android and iPhone)
- Opt-in per phone (Settings → Notifications); never a location in a message
- **Plans** (#24): see F3
- **"Tell me when Lena arrives"** (#25): Lena turns on "Tell friends when I arrive" (off by
  default) and sees who follows her; she can keep single people out ("Who may follow you"), and
  they only see that it isn't on. Friends then tap the bell next to her name on a group page or
  in the Friends list on the Groups tab.
  "Lena is at uni" when her status goes from "not at uni" to "at uni" (detection, iPhone link or
  the switch; leaving ghost mode doesn't count), at most once per arrival and not again within
  2 hours; dropped if not sent within 10 minutes or if she left or went ghost meanwhile
- **Quick pings** (#26): a wave button next to each friend in "At uni now" opens four fixed
  choices (Wave, Coffee?, Mensa?, Study together?); one tap sends one notification,
  "☕ Jonas: Coffee?" / "Jonas saw you're at uni." No free text (not a chat). Only to friends
  who are at uni right now (so never to someone in ghost mode), at most one per friend every
  10 minutes and 10 an hour.
- **Missed pings and plans** (#254): when notifications are off on a phone, the radar's "Turn on
  notifications" card says what was missed instead: "You missed 3 pings", "2 plans made without
  you" or "Missed: 3 pings, 2 plans". Pings are counted by the server when nobody could be notified
  (a number only: no sender, no kind); plans are those of friends that you haven't answered, which
  the radar already has. "Not now" keeps it away for two weeks, it comes back only with something
  new, and the third "Not now" ends it. Not counted: phones that block notifications in the phone's
  settings (the server can't tell), arrivals.
- **Friend requests** (#99): "Jonas wants to be friends on Campus Radar" / "Nothing is shared until
  you say yes." Tapping it opens the Groups tab with the request on top; no Accept button in the
  notification (sharing your status shouldn't be one accidental tap on the lock screen). Once per
  request, and not again for a new request from the same person within 14 days (taking a request
  back and sending it again doesn't ring their phone twice); at most 10 an hour per sender

- **Mensa at 11:00** (#219): removed on the owner's wish (Dec 11, #297), with its Settings
  switch and its notification. The "Who's coming to lunch?" button on today's menu went with the
  calmer Mensa page (#294). Every day shows "🥗 Happy hour at the Cafeteria from 15:15"

- **Happy hour** (#220): opt-in in Settings → Notifications, one switch for both places (owner,
  Dec 11: no choice of places). "🥗 Happy hour at the Cafeteria in 15 min" / "From 15:15: salad, pasta and
  vegetable bars, desserts and soups for half the price", and Café insgrüne's snacks with
  toppings. Times per weekday and closures are data in the app (`reminders/happy-hour.ts`, from
  stwhh.de), Hamburg's public holidays are worked out; set 14 days ahead, also a local
  notification. Cafeteria: 15:15 every weekday (owner: Mon–Thu on Dec 9, Friday too on
  Dec 11; 14:45 is the Mensa's time). Café insgrüne: 17:45, Fri 16:45 (confirmed by the owner
  on Dec 11)

### F4 — Approximate building
- Opt-in ("Show my building" in Settings, Android). Whenever detection runs while the circles say "on campus" (arrival, app opened, background re-check every ≥ 15 min), take **one** location reading and match it to the TUHH building outlines in the app
- Shown as "Mensa (I)" / "Building K" on the radar and "near the Mensa (I)" / "near building K" on the group page; if the reading is too imprecise or between two buildings, no building (only "At uni")
- **Done when:** in a test walk across campus the estimated building is correct most of the time

### F5 — Privacy controls and onboarding
- Onboarding screen that explains *why* the app needs "Always" location permission, before the system dialog appears
- **Ghost mode** toggle: stops sharing immediately and shows me as "Hidden"
- Delete account → removes all my data
- **Done when:** with ghost mode on, friends see "Hidden" and no updates are sent

### F6 — Mensa menu (#28)
- Its own tab at first (owner's pick over a card on the radar); since #217 the **Mensa** part of the
  Campus tab, Groups · **Campus** · Radar · Wallet · Settings
- Today's menu at the Mensa Harburg (Denickestraße 22) from OpenMensa (canteen 1745); "‹ ›" next
  to the day ("Today", "Tomorrow", "Monday") step through the week; after 15:00 it opens on the
  next day. Calm on purpose (#294): no second row of chips, nothing but the menu on the page
- The dishes as one list (counter, name, student price on the right, a Vegan/Vegetarian tag and
  one rating "★ 4,2"), the pasta and vegetable bars as "Sides" below; the Cafeteria's happy hour
  as a quiet line at the bottom. **Tap a dish** for its sheet: price, diet, the rating with its
  count, on the day "How was it?" with your stars, then allergens, additives and the codes from
  the dish's name (e.g. "Mi, GlW")
- Fetched by the phone (or browser) itself, no server of ours involved; kept on the phone, reloaded
  when an hour old; "No menu right now" / "No menu for the next days" when there's nothing to show
- **Done when:** the tab shows the same dishes as the Mensa's own menu on a normal weekday
- **Dish ratings** (#245): in a dish's sheet on today's menu, "How was it?" with 1–5 stars; tapping
  your stars again takes the rating back. The list shows one number per dish (#294): everyone's
  stars for a dish of that name so far, today's and earlier days' together; nothing before anyone
  rated it. One rating per person per dish per day, today only (Hamburg time, checked by the server).
  Anonymous: nobody sees who rated what. Who rated is kept only for the day; after it, ratings
  become anonymous totals per dish name (sum and count) within an hour

### F7 — Wallet: library card and enrollment certificate (#104, #106)
- Its own tab, Groups · Campus · Radar · **Wallet** · Settings (owner's pick over a row in Settings),
  which puts the round Radar button back in the middle
- **Library card** (#104): type in the number under the barcode on the TUB card once, the app
  draws it as a Code 128 barcode (no camera scanning since #124: it saved wrong numbers; cards
  saved with it keep their format and ask to be checked against the plastic card);
  "Show at the desk" fills the screen with the barcode on white, turns the brightness all the way
  up (phones, from 1.1.0) and keeps the screen on
- **Enrollment certificate** (#106): pick the PDF once (the Immatrikulationsbescheinigung from the
  TUHH portal), open it in the phone's own PDF viewer
- **Phone only** (owner's pick): never uploaded, per account on the phone, removed with "Delete
  account"; a new phone means adding them again
- Limits: older laser scanners can't read phone screens; the Open Library door may need the chip
  on the plastic card
- **Stud.IP, TUNE and SOGo** (#228, #292) at the top of the tab (owner's pick, the tab keeps its
  name): three tiles that open Stud.IP's "My courses", TUNE's start page and SOGo (TUHH webmail,
  `sogo.tuhh.de`) in the phone's browser, where students are already signed in; Campus Radar never
  asks for or sees a TUHH password
- **Timetable** (#227), above them, **parked** (owner, Dec 9: hidden in the app, code kept, see
  `timetable-enabled.ts`): your courses and Gruppenübungen from TUNE, added once with
  TUNE's calendar link (read again when the Wallet opens and it's over 6 hours old) or a
  downloaded `.ics` file (a new file replaces the days it covers). One day at a time with chips like
  the Mensa menu ("Today · Tomorrow · Fri"), opening on the next day once today's courses are over;
  "Now" on the running course, a tag for lecture / exercise / Gruppenübung when the title doesn't
  say it, finished ones greyed. A tap opens "My courses" in Stud.IP (or the course's own Stud.IP
  page if the calendar names one). Phone only like the rest of the Wallet: the link has a personal
  key in it, so only the phone reads it, straight from TUNE, never through our server
- **TUNE messages** (#333), right under the TUNE tile: your personal TUNE messages (mostly "new
  status" for an exam), shown as "Exam · New status · Klausur · 01.03.2027", several messages with
  the same text as one row ("3 updates"), three rows until "Show all". Added once with TUNE's
  private feed link (RSS: TUNE → Service → Persönliche Einstellungen → Benachrichtigungen und
  Kommunikation → Kommunikationskanäle anpassen → Feed → "Als Feed abonnieren"; "Feed-
  Sicherheitsmaßnahmen erneuern" there gives a new link and stops the old one); a tap opens the
  message in TUNE. A notification for each new message
  (switch in the section's settings, on when added), from checks when the Wallet opens, when the
  app comes back and in the background; the app says that Android and iPhone decide when
  background checks run, so alerts can be late (iPhones: hours). Phone only: the link works like a
  password, never reaches our server, and goes with sign-out or account deletion
- **Done when:** the library desk and a self-checkout machine read the card from the phone

### F8 — Everyone on campus (milestone 7)
- The radar's filters, from wide to close: **Everyone · Friends · Groups** (#126, built; one row since
  #300). Everyone is every Campus Radar user at uni at TUHH, Friends only mutual friends, Groups everyone
  from your groups. Replaces "All" plus one chip per group; the round radar stays for all three, and it
  opens on Everyone (details in F3)
- In Everyone nobody is named: people you don't know appear as an **avatar**, an emoji (#122), people you
  already see (friends, your groups) as themselves. Everyone gets a random avatar and can change it in
  Settings → Privacy → "Anonymous avatar" (36 animals, no free text). On the radar the avatars sit on the
  rings after the people you know ("+n" over six); in "At uni now" they're one line ("🐢 🐧 🐱 +4 ·
  7 people you don't know"). Sorted by avatar, never by arrival. The headline counts both ("10 people
  at uni"). Refreshed like the campus number (not live: Realtime only sees people you know)
- **Campus map** of TUHH that matches the app's look (#125), opened full screen with "Map" on the
  campus card on the radar: the total on top ("11 people at TUHH right now", "4 somewhere on campus"),
  every building as its real shape, busy ones in green with their number. Pinch to zoom, drag, double
  tap to zoom in or back out, tap a building for its name and number. Building ids are worked out on
  the phone like F4, so only an id is sent. No dots for single people. Drawn from the OpenStreetMap
  outlines in the app, credited on the map ("© OpenStreetMap contributors", links to the licence).
  Refreshed like the campus number (on open, on return, every 2 minutes)
- **On by default**, with one Settings switch to leave Everyone (#100); ghost mode always leaves it, and
  a status older than 12 h isn't counted. "Show my building" is on by default too (friends see your
  building, the map counts it); turned off, the map counts you as "somewhere on campus"
- First step: the campus number card on the radar (#100), shipped before the rest
- **Exact numbers**, also below 5 (owner's choice; the risk of giving someone away was raised and accepted)
- People outside your groups and friends only ever get numbers and avatars: never a name, user id or
  arrival time
- TUHH only
- Asked once (#159, owner's choice on Dec 9, replacing "on without asking" from earlier that day): a
  full-screen question over the radar on first open, recommending yes; either answer is one tap and
  can be changed in Settings. The server's default stays on, so an account that hasn't opened the
  app since then is counted until it answers. GDPR's privacy-by-default rule may expect an opt-in
  for an official version (#159)
- **Done when:** someone with no friends on campus sees how many people are there and in which
  buildings, and no stranger's name, id or arrival time ever reaches their app

### F9 — Campus events (milestone 9)
- "Coming up at TUHH": events from the AStA's public calendars (the AStA's own, its "all events"
  collection, the student councils' and the Kino-AG's, all listed on asta.tuhh.de/events) and
  TUHH's own event calendar (#249), which the server reads at most once an hour per source (the
  `import-events` Edge Function, started when someone opens the events); the weekly AStA
  newsletter's items may follow later (#218). The AStA's and councils' weekly meetings ("Sitzung") are left
  out (owner, Dec 9), and an event two calendars both list shows once
- A small **"All ▾"** picker next to "Coming up" picks the calendars (All calendars · AStA · TUHH,
  remembered on the phone; #300 made it one pill instead of a chip row); the details say which
  calendar an event is from
- **"I'm going"** on each event: your groups and friends see your name, everyone else only a number
  ("Lena, Jonas + 12 going"), and people who left Everyone aren't in strangers' numbers; one line
  under the button says so. Nothing to do with detection or location
- Where (owner's pick, Dec 9): the Mensa tab becomes **Campus**, with Events and Mensa in one
  switch at the top (#300; it always opens on the Mensa, owner Dec 11, except from the radar's events line). Study spaces (#222) were a third
  part until the owner removed them (Dec 11); and one line on the radar ("Lena and Jonas are going
  to Uni-Quiz"), only when friends are going to something today. A tap on it opens the events
- Events by day (Today, Tomorrow, then the date), each with its time ("18:00–20:00", "Now · until
  20:00", "All day"), place, who's going and "I'm going"; a tap opens the details with the
  AStA's text and a link to the event's page
- No history: events and who was going are deleted a day after the event
- **Done when:** this week's AStA events show up without anyone typing them in, and friends see
  each other's "I'm going"

### F10 — Home-screen widget (#29, Android first)
- A 2 × 2 widget (resizable): "Campus Radar", the number big in the "at uni" colour, "friends at uni",
  "Updated Tue 14:05". "Nobody at uni yet" without a number; "Open Campus Radar to see who's at uni"
  before the first start and after signing out. Follows the phone's light/dark mode and the app's
  language (English or German)
- **Count only** (owner's pick): a home screen is seen by anyone near the phone, so no names (names
  only ever as an opt-in, later). Counts the people you know at uni, like the radar's "3 friends at
  uni" (friends and groups; never the strangers on Everyone)
- The widget can't load anything by itself: the app gives it the number whenever the radar loads
  (opening the app, live updates, pull to refresh) and in the background re-check (every 15 min or
  later, only with automatic detection on). The weekday in "Updated" keeps an old number honest
- A tap anywhere on it opens the app
- iPhone widget later, with the same code (expo-widgets draws both)
- **Done when:** with automatic detection on, the widget shows the radar's number within about
  half an hour of a friend arriving, without opening the app

## 6. Detection design

### Campus geofence
- One or a few circular geofences covering the TUHH buildings in Harburg (main campus around Am Schwarzenberg-Campus, plus outlying buildings if needed)
- **Chosen:** one pair of circles over the main campus, centre 53.4613, 9.9692, radii 300 m and 450 m, based on OpenStreetMap building positions. Adjust after test walks. The buildings on Harburger Schloßstraße (~1 km east) are not covered
- Platform limits: iOS allows max **20** monitored regions per app, Android max **100** geofences — plenty for this

### Avoiding flicker
- GPS near the campus edge can trigger enter/exit repeatedly. Use **hysteresis with two circles**: entering the inner circle means "at uni", and only leaving the outer circle (~150 m larger) means "not at uni". Crossings in the ring between them change nothing
- A ~10-minute exit timer was rejected: a background task only runs briefly after an event, so nothing would be awake to finish the wait
- **Stale status rule:** if a user's status hasn't been refreshed for 12 hours, show "Unknown" instead of "At uni" (e.g. phone died on campus)
- Optional: reset everyone to "Not at uni" at 3:00 at night

### Building estimate
- Store the buildings' outlines (OpenStreetMap, in the app, not the database): neighbours are only 4–15 m apart, so outlines beat centre points
- A reading counts only with accuracy ≤ 30 m: inside an outline → that building; outside → the nearest one if ≤ 20 m away and ≥ 5 m nearer than the next; otherwise no building (thresholds to tune after the test walk, #27)
- Coordinates are used **only on the device** to compute the building; only the building name is sent
- Planned (F8, #123): "Show my building" on by default, so friends see your building and the campus
  map can count it, once the test walk (#27) shows it's accurate enough
- Until then (#202): a card on the radar asks people who keep it off to turn it on, only while
  automatic detection is on (it can't work otherwise) and never in ghost mode. "Not now" hides it for
  two weeks; after the third "Not now" it never returns. Settings keeps the switch

### Later options (not MVP)
- One-tap manual location ("Library", "Mensa") that clears on leaving campus
- Wi-Fi/eduroam access-point matching (Android only — iOS restricts background Wi-Fi info)

## 7. Privacy principles

1. **Status, not coordinates.** About where you are, the server only ever stores `at_uni / not_at_uni / hidden`, a building letter, and timestamps
2. **No history.** One row per user with the current state, overwritten on update
3. **Campus-only.** Outside the geofence, the app knows nothing about where you are
4. **Opt-in and visible.** Joining is voluntary; ghost mode is one tap away
5. **Only your groups and the friends you accepted.** Database row-level security ensures only members of your groups and friends you accepted can read your status; a pending friend request shares nothing but names. Everyone else only gets numbers and an anonymous avatar (F8), never your name, user id or
   arrival time; the numbers are worked out live and never stored
6. Use Supabase's **EU region** (Frankfurt) — DSGVO-friendly

## 8. Data model (Supabase / Postgres)

| Table | Columns | Notes |
|---|---|---|
| `profiles` | `id` (= auth user id), `display_name`, `avatar_url`, `created_at`, `arrival_alerts_allowed`, `counted_on_campus` | One per user. `counted_on_campus` (default true) = "Show me in Everyone" ("Count me on campus" before #122); the number itself comes from `campus_count()`, which reads `presence` and returns only the total |
| Storage bucket `avatars` | one file per person, `<user id>/photo.jpg` (JPEG ≤ 200 KB) | Profile photos (#321). Private: you write only your own file; your groups and friends may only download it (no links, no listing), not across a block; `people_photos()` says who among them has one and since when. Removed through Storage before `delete_my_account()`, which refuses otherwise |
| `private.everyone_avatars` | `user_id` (PK), `avatar` (one of 36 animals), `updated_at` | Everyone's avatar (#122), random at sign-up. Not readable from the app: only `my_everyone_avatar()` / `set_my_everyone_avatar()` for your own, and `everyone_at_uni()`, which returns only the avatars of people at uni you don't know (no id, name or time). `campus_counts()` gives the campus map's number per building (#125) |
| `groups` | `id`, `name`, `invite_code` (unique), `created_by`, `created_at` | |
| `group_members` | `group_id`, `user_id`, `joined_at` | Primary key (group_id, user_id) |
| `presence` | `user_id` (PK), `status` (`at_uni` \| `not_at_uni` \| `hidden`), `building` (nullable), `status_since`, `updated_at`, `note` (nullable, ≤ 40), `note_set_at`, `free_until` (nullable) | Current state only, no history. `status_since` = when the status began ("at uni since"), `updated_at` = last refresh (12 h rule); both set by a trigger, which also deletes the note and `free_until` outside "at uni" (and a passed `free_until`). `free_until` is only set through `set_free(minutes)` (30, 60, 120, or 0 to end it) |
| `plans` | `id`, `group_id`, `created_by`, `title` (≤ 40), `starts_at`, `created_at` | Visible to the group until an hour after `starts_at`, then deleted (`pg_cron`, every 15 min) |
| `plan_answers` | `plan_id`, `user_id`, `answer` (`in` \| `out`), `answered_at` | Written only through `answer_plan()` |
| `arrival_alerts` | `follower_id`, `friend_id`, `created_at` | "Tell me when X arrives" (#25): only while the friend allows it (`profiles.arrival_alerts_allowed`) and hasn't blocked you (`arrival_alert_blocks`, readable only by whoever blocks). Written only through `set_arrival_alert()` / `set_arrival_block()` |
| `private.friendships` | `user_a`, `user_b` (smaller id first), `requested_by`, `status` (`pending` \| `accepted` \| `declined`), `created_at`, `answered_at` | One row per pair. Not readable from the app: written and read only through `send_friend_request()`, `answer_friend_request()`, `remove_friend()`, `my_friends()`, `my_friend_requests()` (the sender sees a declined request as pending). Unaccepted requests expire after 14 days (`pg_cron`, daily) |
| `private.friend_codes` | `user_id` (PK), `code` (unique), `created_at` | One personal code per person, only through `my_friend_code()` / `renew_friend_code()`; never listed |
| `feedback` | `id`, `user_id` (nullable = anonymous), `message` (1–2000), `created_at` | Written only through `send_feedback()`; nobody can read it from the app. Named feedback is deleted with the account |
| `private.last_active` | `user_id` (PK), `opened_on`, `at_uni_on` | Usage numbers (#175): the last German day the app was opened (`note_app_open()`) and the last day at uni (trigger on `presence`), overwritten, deleted with the account. Not readable from the app |
| `private.usage_daily` | `day` (PK) and numbers only: `sign_ups`, `accounts_deleted`, `opened`, `at_uni`, `plans`, `plans_with_two_in` (counted as it happens), `accounts`, `opened_7d`, `opened_28d`, `at_uni_7d`, `peak_at_uni`, `week4_cohort`, `week4_opened` (hourly `pg_cron` check) | No user ids. Read in the dashboard, also by week (`private.usage_weekly`); see docs/OPERATIONS.md |
| `events` | `id`, `source` (`asta` \| `tuhh` \| `newsletter` \| `editor`), `source_uid`, `title` (≤ 200), `description` (≤ 2000), `location`, `url` (web links only), `starts_at`, `ends_at`, `all_day`, `updated_at` | Campus events (F9, #217), public information: every signed-in person reads them, only the `import-events` Edge Function writes them (`save_events()`). Deleted a day after they end (`pg_cron`, nightly) |
| `event_going` | `event_id`, `user_id`, `created_at` | "I'm going", written only through `set_event_going()`. Readable for yourself, your groups and your friends; everyone else only gets numbers (`event_going_counts()`, without people who left Everyone). Goes with the event or the account |
| `private.event_imports` | `source` (PK), `started_at`, `finished_at`, `event_count`, `error` | When each calendar was last read, so it's read at most once an hour (`claim_event_import()`); one row per source, overwritten |
| `private.push_tokens` | `token` (PK), `user_id`, `platform`, `language`, `updated_at` | One per phone with notifications on (#23); deleted when turned off, when Expo reports it dead, or with the account |
| `private.plan_notifications` / `private.arrivals` / `private.pings` / `private.friend_request_notifications` | who, whom (or which plan), when | Short-lived records so each notification goes out once and within its limits; deleted after an hour (pings) up to 14 days (friend requests). `arrivals` is one row per person, overwritten |
| `private.missed_pings` | `user_id` (PK), `missed`, `since`, `last_at` | A number of pings nobody could be told about (#254), no senders; deleted after 30 days or when notifications go on |
| `public.arrival_alert_blocks` | `owner_id`, `blocked_id`, `created_at` | Who may not follow your arrivals (#25), readable only by you |
| `private.blocks` / `private.reports` | blocks: `blocker_id`, `blocked_id`; reports: reporter, reported person or plan, `reason`, `details`, `shown_text`, `created_at`, `emailed_at` | Report and block (#173). Reports are emailed to the app's mailbox and deleted after 90 days (`pg_cron`) |
| `private.mensa_ratings` / `private.mensa_dish_totals` | ratings: `user_id`, `rated_on`, `dish`, `stars`; totals: `dish`, `stars_sum`, `ratings` | Dish ratings (F6): with your account for the day only, then folded into anonymous totals per dish name (hourly `pg_cron`) |
| `private.day_moods` | `user_id` (PK), `mood`, `day`, `set_at` | Campus mood (#283): today's emoji per person, counts only for everyone else |
| `private.im_here_taps` | one row: `total`, `day`, `minute`, `minute_taps` | Today's total of everyone's "I'm here" taps (#282), no user ids; the floats themselves are Realtime Broadcast and never stored |
| `private.terms_acceptances` | `user_id` (PK), `version`, `first_accepted_at`, `accepted_at` | Which version of the terms of use someone accepted and when (#174) |
| `private.invite_code_failures` | `id`, `user_id`, `failed_at` | Wrong group or friend codes, for the limit of 10 an hour |
| `private.status_links` | `user_id` (PK), `token_hash`, `created_at` | The retired web version's Shortcuts links (#137), stored only as a hash; to be removed |
| `private.space_reports` / `private.space_report_log` / `private.mensa_calls` | | Study spaces (#222) and the Mensa call (#285), both removed from the app on Dec 11; tables to be dropped (#358) |

**Row-level security (required on every table):**
- A user can read `profiles` and `presence` rows only of users who share a group with them or are their accepted friends (`private.my_people_ids()`)
- A user can write only their own `presence` row
- Group invite codes and friend codes can be looked up only to join or to send a request (10 wrong codes an hour, both kinds together)

## 9. Tech stack

| Part | Choice | Why |
|---|---|---|
| App | **Expo (React Native) + TypeScript** | One codebase for iOS and Android, big ecosystem, beginner-friendly |
| Navigation | Expo Router | File-based routing, Expo default |
| Location | `expo-location` + `expo-task-manager` | Geofencing with background tasks |
| Backend | **Supabase** (Auth, Postgres, Realtime), EU region | Login, database and live updates without writing a server |
| Builds | EAS Build (development builds) | Background location does **not** work in Expo Go |
| Distribution | iOS: TestFlight (Apple Developer account, 99 USD/yr) · Android: internal testing track or APK | Getting the app onto friends' phones |

## 10. Screens

1. **Welcome / sign in**
2. **Location permission explainer** → system permission dialogs
3. **Get started** — join or create a group (invite code), or add a single friend (friend code); shown until you have a group, a friend or a friend request (#97), or tap "Look around first" to use Everyone, the map, the Mensa and events alone (#268)
4. **Who's at uni** — main list (default screen)
5. **Settings** — one list like the phone's own settings (#297): Profile (name), Location
   (detection, building), Privacy (ghost mode, Everyone, anonymous avatar, blocked people),
   Notifications (push, arrivals, happy hour), Appearance (theme, language), Help & info (how it
   works, what's new, feedback, privacy policy), Account (download your data, sign out, delete
   account), and the version small at the bottom (long press: detection log). Tappable rows all
   look the same; ⓘ only on switches that decide who learns something about you
6. **Campus** — Events at TUHH with "I'm going" (#217), and the Mensa: today's menu and the rest
   of the week (#28)
7. **Wallet** — Stud.IP, TUNE and SOGo buttons (#228, #292) (the timetable from TUNE, #227, is parked), your TUNE messages with notifications (#333), library card barcode to show at the desk (#104), enrollment certificate (#106)
8. **Groups** — Friends first (requests to answer, requests you sent, friends with their status, "+ Add a friend" with your code, QR and link; tap someone to remove them or take a request back), then your groups, each group's members with their status, invite code, rename, leave, join or create more
9. **What's new** — after an update, a few swipeable cards with the newest features, shown once
   over the radar (not to accounts made after the update), again from Settings → Help & info (#87)
10. **New version ready** — a banner at the top of any screen with "Restart" when a new version
    is waiting (#114)
11. **Home-screen widget** (Android) — "3 friends at uni" outside the app (F10, #29)

## 11. Platform notes

- **iOS:** needs "Always" location permission and `UIBackgroundModes: location`; Apple reviews the reason text carefully, so the explanation must be clear and honest
- **Android:** needs `ACCESS_FINE_LOCATION` and `ACCESS_BACKGROUND_LOCATION` (requested in a separate step on Android 10+); some manufacturers (Samsung, Xiaomi, Huawei) aggressively kill background apps — onboarding may need a hint to disable battery optimisation for the app
- **Testing:** simulators can fake locations, but real behaviour must be tested on real phones, on campus, with the app closed

## 12. Roadmap

Planned work lives in [GitHub Issues](https://github.com/ahmedk282005/uni-radar/issues),
grouped into [milestones](https://github.com/ahmedk282005/uni-radar/milestones), each with a
goal: 1 Beta-ready · 2 Easy to use · 3 iPhone app · 4 Notifications · 5 Campus app ·
6 One-to-one friends · 7 Everyone on campus · 8 Official university app · 9 Daily campus life ·
10 Public launch.
Open product questions (e.g. how precisely to show where on campus someone is) are issues too.
Done so far: sections 5–11 above, plus the 2026-12 redesigns (notes, plans, light/dark mode in
TUHH-inspired colours; the calmer "Sonar" radar with one Everyone · Friends · Groups switch).
