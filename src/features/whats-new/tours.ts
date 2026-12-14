import type { SymbolViewProps } from "expo-symbols";

import { TIMETABLE_ENABLED } from "@/features/timetable/timetable-enabled";
import { currentLanguage } from "@/lib/i18n/strings";

import { germanCard } from "./tour-strings";

// "What's new" (#87): a few swipeable cards shown once after an update, because testers don't
// read release notes. Plain data, so a new feature is a few lines here and a new update simply
// adds a tour at the end of TOURS. Each card's German goes in tour-strings.ts (#154).

// Where the app runs. The web version is for iPhones until the iOS app exists.
export type TourPlatform = "android" | "ios" | "web";

// Which picture sits at the top of a card (drawn in TourArt.tsx in the app's own style).
export type TourArtKind =
  | "radar"
  | "plans"
  | "notification"
  | "qr"
  | "extras"
  | "mensa"
  | "wallet"
  | "campus"
  | "friends"
  | "everyone"
  | "map"
  | "events"
  | "timetable";

export type TourPoint = {
  icon: SymbolViewProps["name"];
  text: string;
  // Only on these platforms; everywhere if left out.
  platforms?: TourPlatform[];
};

export type TourCard = {
  id: string;
  art: TourArtKind;
  title: string;
  text?: string;
  // Replaces `text` on the web version, where some things work differently.
  webText?: string;
  // Short lines with an icon, for a card that groups small changes.
  points?: TourPoint[];
  // A button on the card itself, so trying the feature is one tap away.
  action?: "turn-on-notifications";
  // Only on these platforms; everywhere if left out.
  platforms?: TourPlatform[];
  // The tour this card already came in. A phone that showed that tour (or a newer one) skips the
  // card here; a phone that missed it gets it now.
  firstIn?: string;
};

export type Tour = {
  // Sorts in time order (a date, plus a letter for a second tour on the same day): a phone shows
  // a tour only if it hasn't seen this one or a newer one, so going back to an older version
  // never shows an old tour again.
  id: string;
  // Accounts created after this started out with these features (intro, radar tips), so
  // "what's new" would be nothing new to them.
  since: string;
  cards: TourCard[];
};

// The campus number's card (#100), in two tours: its own and the friends tour after it (there
// with `firstIn`, so it isn't shown twice).
const CAMPUS_CARD: TourCard = {
  id: "campus",
  art: "campus",
  title: "Who's on campus",
  text: "Under the radar you now see how many Campus Radar users are at TUHH right now, not just friends. Nobody is named, and ghost mode is never counted. Rather not be counted? Settings → Privacy.",
};

// Everyone (#122, #126) and the campus map (#125), in the Everyone tour and again in the events
// tour after it.
const EVERYONE_CARD: TourCard = {
  id: "everyone",
  art: "everyone",
  title: "Everyone at TUHH",
  text: "The radar now opens on Everyone: who's at TUHH right now. People you know show by name, the rest as animal avatars, never named. Friends and My groups narrow it down. Pick your avatar, or leave Everyone, in Settings → Privacy.",
};

const MAP_CARD: TourCard = {
  id: "map",
  art: "map",
  title: "The campus map",
  text: "Tap “Map” on the campus card under the radar to see how many people are in each TUHH building right now. Numbers only, nobody named. You count in a building when “Show my building” is on (Settings → Location).",
};

// Campus events (#217), in the events tour and again in the timetable tour after it.
const EVENTS_CARD: TourCard = {
  id: "events",
  art: "events",
  title: "What's on at TUHH",
  text: "The Mensa tab is now Campus: Events shows what's on at TUHH from the AStA's and TUHH's calendars, and the Mensa menu is one tap away. Tap “I'm going” so your friends see it. When friends are going to something today, the radar tells you.",
};

// The course planner (#227), in the timetable tour and again in the Mensa ratings tour after it.
const TIMETABLE_CARD: TourCard = {
  id: "timetable",
  art: "timetable",
  title: "Your timetable in Wallet",
  text: "Add your TUNE timetable once, and Wallet shows your lectures and Gruppenübungen day by day, only on your phone. Tap a course to open your Stud.IP courses and their files. Stud.IP and TUNE now have buttons there too.",
};

// The timetable card only while the planner is on: it's parked (owner, Dec 9), so friends never
// get a card for something they can't find.
function timetableCards(card: TourCard): TourCard[] {
  return TIMETABLE_ENABLED ? [card] : [];
}

// Mensa dish ratings (#245), in the ratings tour and again in the events tour after it.
const EVENT_SOURCES_CARD: TourCard = {
  id: "event-sources",
  art: "events",
  title: "More events",
  text: "Campus → Events now also has TUHH's own calendar (talks, workshops, exhibitions) and the student councils' and Kino-AG's events. Tap AStA or TUHH above the list to see only those, or All.",
};

const MENSA_RATINGS_CARD: TourCard = {
  id: "mensa-ratings",
  art: "mensa",
  title: "Rate the Mensa",
  text: "Ate at the Mensa? Give today's dish 1 to 5 stars under Campus → Mensa. Everyone sees the average, nobody sees who rated what. Dishes that come back show what people thought last time.",
};

// One-to-one friends (#97), in the friends tour and again in the Everyone tour after it.
// The Dec 11 tidy-up (#300, #294, #297).
const CALMER_RADAR_CARD: TourCard = {
  id: "calmer-radar",
  art: "radar",
  title: "A new radar",
  text: "One switch at the top: Everyone, Friends or Groups. The big number says how many are here. Plans slide sideways under the radar, with Share and Report behind “⋯”. “I'm here” is the white button by the radar. Tips come one at a time.",
};

const THINGS_MOVED_CARD: TourCard = {
  id: "things-moved",
  art: "extras",
  title: "Where things moved",
  points: [
    {
      icon: { ios: "building.columns", android: "account_balance" },
      text: "Campus: Mensa and Events in one switch. Calendars sit behind “All ▾”.",
    },
    { icon: { ios: "fork.knife", android: "restaurant" }, text: "Mensa: one list. Tap a dish for price, allergens and stars." },
    { icon: { ios: "gearshape", android: "settings" }, text: "Settings: one tidy list with clear sections." },
  ],
};

const FRIENDS_CARD: TourCard = {
  id: "friends",
  art: "friends",
  title: "Friends, no group needed",
  text: "Someone outside your groups? Open Groups, tap “+\u00A0Add a friend” and share your friend code, link or QR code. They get a request and decide. Once they accept, you both see when the other is at uni.",
};

// Oldest first; only the last one is ever shown by itself.
export const TOURS: Tour[] = [
  {
    // The radar redesign, notes hint, QR invites, notifications (plans #24, arrivals #25, waves
    // #26), vibrations and more (Dec 4–5, 2026).
    id: "2026-12-05",
    // About when this tour was written: the radar part reached friends at 23:00, notifications
    // follow with this update.
    since: "2026-12-05T01:00:00Z",
    cards: [
      {
        id: "radar",
        art: "radar",
        title: "Your new radar",
        text: "You're in the middle, and friends at uni pop up around you. To see everyone in a group, open it under Groups. The round Radar button always brings you back.",
      },
      {
        id: "notes-plans",
        art: "plans",
        title: "Notes and plans",
        text: "Tap your circle to add a note, like “library, 2nd floor”. Want company? “+\u00A0New plan” asks your group, and they answer with one tap.",
      },
      {
        id: "notifications",
        art: "notification",
        title: "Notifications are here",
        points: [
          {
            icon: { ios: "calendar", android: "event" },
            text: "New plans, answered right from the notification.",
          },
          {
            icon: { ios: "bell", android: "notifications_active" },
            text: "Tap a friend's bell on the group page to hear when they arrive. Your own switch is in Settings.",
          },
          {
            icon: { ios: "hand.wave", android: "waving_hand" },
            text: "Tap the hand next to a friend at uni to wave or ask “Coffee?”.",
          },
        ],
        action: "turn-on-notifications",
        // The web version can't receive notifications (and has no bells); the iPhone app will.
        platforms: ["android", "ios"],
      },
      {
        id: "qr",
        art: "qr",
        title: "Invite with a QR code",
        text: "Friends next to you? Open a group, tap “Show QR code”, and they scan it to join. To scan a friend's code, tap “Scan QR code” under Groups.",
        webText: "Friends next to you? Open a group, tap “Show QR code”, and they scan it with their phone's camera to join.",
      },
      {
        id: "extras",
        art: "extras",
        title: "A few more things",
        points: [
          { icon: { ios: "chevron.down", android: "swipe_down" }, text: "Pull a sheet down to close it." },
          {
            icon: { ios: "hand.tap", android: "vibration" },
            text: "Buttons give a small tick when you tap them.",
          },
          {
            icon: { ios: "arrow.down.circle", android: "system_update" },
            text: "Updates now arrive the first time you open the app.",
            platforms: ["android"],
          },
          {
            icon: { ios: "building.2", android: "apartment" },
            text: "“Show my building” (Settings → Location) tells friends which building you're in. Off unless you turn it on.",
            platforms: ["android"],
          },
        ],
        // On the web only the first line would be left, too little for a card of its own.
        platforms: ["android", "ios"],
      },
    ],
  },
  {
    // The Mensa tab (#28) and the Wallet tab (#104, #106), Dec 8, 2026.
    id: "2026-12-08",
    // About when this tour was written; the update reaches friends after the owner's test.
    since: "2026-12-08T12:00:00Z",
    cards: [
      {
        id: "mensa",
        art: "mensa",
        title: "Today's Mensa menu",
        text: "The new Mensa tab shows today's dishes at the TUHH Mensa with student prices, and the rest of the week is one tap away. Allergens sit under “Allergens and labels” on each dish.",
      },
      {
        id: "wallet",
        art: "wallet",
        title: "Library card on your phone",
        // Typed in everywhere since #124 (the camera scanner saved wrong numbers).
        text: "Type your TUB library card number into the new Wallet tab, then show the barcode at the library. Your enrollment certificate PDF fits in too. Both stay on your phone, never uploaded.",
        webText:
          "Type your TUB library card number into the new Wallet tab, then show the barcode at the library. Your enrollment certificate PDF fits in too. Both stay on this phone, never uploaded.",
      },
    ],
  },
  {
    // The campus number (#100). Its own tour: the Dec 8 tour above already reached friends, and a
    // phone never shows a tour again once it has seen it.
    id: "2026-12-09",
    // Just after this update ships (night of Dec 8–9): an account made in between would see the
    // card once more, which beats missing it.
    since: "2026-12-09T06:00:00Z",
    cards: [CAMPUS_CARD],
  },
  {
    // One-to-one friends (#97), the update after the campus number (1.1.5). Only the newest tour
    // shows by itself, so a phone that never opened 1.1.5 would miss the campus card: it comes
    // again here, and phones that already showed it skip it.
    id: "2026-12-09b",
    // About when this tour was written; move it to the shipping time if that's much later.
    since: "2026-12-09T06:00:00Z",
    cards: [
      { ...CAMPUS_CARD, firstIn: "2026-12-09" },
      FRIENDS_CARD,
    ],
  },
  {
    // Everyone on campus (milestone 7): avatars (#122), the Everyone / Friends / My groups chips
    // (#126) and the campus map (#125), all in one update. Brings the friends card again for
    // phones that skipped 1.1.8, so nobody misses it.
    id: "2026-12-09c",
    // About when this tour was written; move it to the shipping time if that's much later.
    since: "2026-12-09T08:00:00Z",
    cards: [
      { ...FRIENDS_CARD, firstIn: "2026-12-09b" },
      EVERYONE_CARD,
      MAP_CARD,
    ],
  },
  {
    // Campus events (#217): the Mensa tab became Campus, with Events from the AStA's calendar,
    // "I'm going", and one line on the radar when friends are going to something today. Brings
    // the friends, Everyone and map cards again for phones that never opened 1.1.13.
    id: "2026-12-09d",
    // About when this tour was written; move it to the shipping time if that's much later.
    since: "2026-12-09T13:00:00Z",
    cards: [
      { ...FRIENDS_CARD, firstIn: "2026-12-09b" },
      { ...EVERYONE_CARD, firstIn: "2026-12-09c" },
      { ...MAP_CARD, firstIn: "2026-12-09c" },
      EVENTS_CARD,
    ],
  },
  {
    // The course planner (#227): your TUNE timetable at the top of the Wallet tab, plus the
    // Stud.IP and TUNE buttons (#228) that came with 1.1.21 without a card. Brings the cards of
    // the tours before it again for phones that missed them (friends are still on 1.1.19).
    id: "2026-12-09e",
    // About when this tour was written; move it to the shipping time if that's much later.
    since: "2026-12-09T16:00:00Z",
    cards: [
      { ...FRIENDS_CARD, firstIn: "2026-12-09b" },
      { ...EVERYONE_CARD, firstIn: "2026-12-09c" },
      { ...MAP_CARD, firstIn: "2026-12-09c" },
      { ...EVENTS_CARD, firstIn: "2026-12-09d" },
      ...timetableCards(TIMETABLE_CARD),
    ],
  },
  {
    // Mensa dish ratings (#245): stars on today's dishes, everyone's averages, "Last time" for
    // dishes that come back. Brings the Dec 9 cards again for phones that missed them.
    id: "2026-12-09f",
    // About when this tour was written; move it to the shipping time if that's much later.
    since: "2026-12-09T16:30:00Z",
    cards: [
      { ...FRIENDS_CARD, firstIn: "2026-12-09b" },
      { ...EVERYONE_CARD, firstIn: "2026-12-09c" },
      { ...MAP_CARD, firstIn: "2026-12-09c" },
      { ...EVENTS_CARD, firstIn: "2026-12-09d" },
      ...timetableCards({ ...TIMETABLE_CARD, firstIn: "2026-12-09e" }),
      MENSA_RATINGS_CARD,
    ],
  },
  {
    // More events (#249): TUHH's own calendar and all of the AStA's (councils, Kino-AG), with
    // All · AStA · TUHH chips. Brings the Dec 9 cards again for phones that missed them.
    id: "2026-12-09g",
    // About when this tour was written; move it to the shipping time if that's much later.
    since: "2026-12-09T17:30:00Z",
    cards: [
      { ...FRIENDS_CARD, firstIn: "2026-12-09b" },
      { ...EVERYONE_CARD, firstIn: "2026-12-09c" },
      { ...MAP_CARD, firstIn: "2026-12-09c" },
      { ...EVENTS_CARD, firstIn: "2026-12-09d" },
      ...timetableCards({ ...TIMETABLE_CARD, firstIn: "2026-12-09e" }),
      { ...MENSA_RATINGS_CARD, firstIn: "2026-12-09f" },
      EVENT_SOURCES_CARD,
    ],
  },
  {
    // More events (#249): TUHH's own calendar and all of the AStA's (councils, Kino-AG), with
    // All · AStA · TUHH chips. Brings the Dec 9 cards again for phones that missed them.
    id: "2026-12-10",
    // About when this tour was written; move it to the shipping time if that's much later.
    since: "2026-12-10T12:00:00Z",
    cards: [
      { ...EVERYONE_CARD, firstIn: "2026-12-09c" },
      { ...MAP_CARD, firstIn: "2026-12-09c" },
      { ...EVENTS_CARD, firstIn: "2026-12-09d" },
      ...timetableCards({ ...TIMETABLE_CARD, firstIn: "2026-12-09e" }),
      { ...MENSA_RATINGS_CARD, firstIn: "2026-12-09f" },
      { ...EVENT_SOURCES_CARD, firstIn: "2026-12-09g" },
      {
        id: "campus-live",
        art: "campus",
        title: "Campus right now, live",
        text: "At uni? Tap “I'm here” on the campus card as often as you like: your avatar floats up on everyone's radar. Pick today's mood, see who wants Mensa when, spot the early bird 🌅. Busy buildings glow on the map.",
      },
    ],
  },
  {
    // The Dec 11 tidy-up (#300 radar + Campus, #294 Mensa, #297 Settings): things moved, so say
    // where. Only the two new cards: older ones mention things that are gone now (Mensa call,
    // calendar chips), so phones that missed them don't get them again.
    id: "2026-12-11",
    // About when this tour was written; move it to the shipping time if that's much later.
    since: "2026-12-11T06:00:00Z",
    cards: [CALMER_RADAR_CARD, THINGS_MOVED_CARD],
  },
  {
    // TUNE messages in the Wallet (#333), with a notification for new ones. Brings the Dec 11
    // cards again for phones that missed them. No web card: the web version has no notifications.
    id: "2026-12-14",
    // About when this tour was written; move it to the shipping time if that's much later.
    since: "2026-12-14T23:00:00Z",
    cards: [
      {
        id: "tune-messages",
        art: "wallet",
        title: "Your TUNE messages",
        text: "New exam status in TUNE? Add your private TUNE feed link once in the Wallet, under TUNE, and your phone tells you. The link stays on your phone. Your phone decides when to check, so a notification can come late.",
        platforms: ["android", "ios"],
      },
      { ...CALMER_RADAR_CARD, firstIn: "2026-12-11" },
      { ...THINGS_MOVED_CARD, firstIn: "2026-12-11" },
    ],
  },
  {
    // Profile photos (#321). Comes with app install 1.2.0, which brings the photo picker: an older
    // install can't add a photo, so the card would point at nothing. When this merges with the
    // native batch, keep this tour last and give it that day's id.
    id: "2026-12-14b",
    // About when this tour was written; move it to the shipping time if that's much later.
    since: "2026-12-14T23:30:00Z",
    cards: [
      {
        id: "profile-photo",
        art: "friends",
        title: "Your photo on the radar",
        text: "Add a photo of yourself in Settings → Profile → Photo, so friends spot you at a glance. Only your friends and groups see it. In Everyone you stay an animal, and without a photo you keep your initials.",
      },
    ],
  },
];

// A card as this platform shows it: the right text, only the points that apply.
export type ShownCard = {
  id: string;
  art: TourArtKind;
  title: string;
  text: string | null;
  points: { icon: SymbolViewProps["name"]; text: string }[];
  action: TourCard["action"] | null;
};

function isFor(platforms: TourPlatform[] | undefined, platform: TourPlatform): boolean {
  return platforms === undefined || platforms.includes(platform);
}

// `seenId`: the newest tour this phone had shown before this one opened (null: none, or opened
// from Settings, which shows every card).
export function cardsFor(tour: Tour, platform: TourPlatform, seenId: string | null = null): ShownCard[] {
  const isGerman = currentLanguage() === "de";
  return tour.cards
    .filter((card) => isFor(card.platforms, platform))
    .filter((card) => card.firstIn === undefined || seenId === null || seenId < card.firstIn)
    .map((card) => (isGerman ? germanCard(card) : card))
    .map((card) => ({
      id: card.id,
      art: card.art,
      title: card.title,
      text: (platform === "web" ? (card.webText ?? card.text) : card.text) ?? null,
      points: (card.points ?? [])
        .filter((point) => isFor(point.platforms, platform))
        .map((point) => ({ icon: point.icon, text: point.text })),
      action: card.action ?? null,
    }));
}

export function latestTour(tours: readonly Tour[] = TOURS): Tour | null {
  return tours.length === 0 ? null : tours[tours.length - 1];
}

// The tour to show by itself when the app opens, or null. Only the newest one: someone who
// missed two updates gets one short tour, not two. `seenId` is the newest tour this phone has
// shown (null: none yet); `accountCreatedAt` comes from the signed-in account.
export function tourToShow(
  tours: readonly Tour[],
  seenId: string | null,
  accountCreatedAt: string,
  platform: TourPlatform,
): Tour | null {
  const tour = latestTour(tours);
  if (tour === null) {
    return null;
  }
  if (seenId !== null && seenId >= tour.id) {
    return null;
  }
  // An unreadable date counts as an older account: better one tour too many than a missed one.
  if (Date.parse(accountCreatedAt) >= Date.parse(tour.since)) {
    return null;
  }
  return cardsFor(tour, platform, seenId).length > 0 ? tour : null;
}
