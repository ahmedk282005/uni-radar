import { TIMETABLE_ENABLED } from "@/features/timetable/timetable-enabled";
import { setLanguageForTests } from "@/lib/i18n/strings";

import { GERMAN_TOUR_CARDS } from "./tour-strings";
import { cardsFor, latestTour, TOURS, tourToShow, type Tour, type TourPlatform } from "./tours";

const PLATFORMS: TourPlatform[] = ["android", "ios", "web"];

const OLD_ACCOUNT = "2026-11-20T10:00:00Z";

function tour(id: string, since: string, platforms?: TourPlatform[]): Tour {
  return { id, since, cards: [{ id: "a", art: "radar", title: "A", text: "Text", platforms }] };
}

describe("tourToShow", () => {
  const tours = [tour("2026-12-05", "2026-12-04T23:00:00Z")];

  it("shows the newest tour to an account from before it, once", () => {
    expect(tourToShow(tours, null, OLD_ACCOUNT, "android")?.id).toBe("2026-12-05");
    expect(tourToShow(tours, "2026-12-05", OLD_ACCOUNT, "android")).toBeNull();
  });

  it("skips it for accounts that started out with these features", () => {
    expect(tourToShow(tours, null, "2026-12-05T08:00:00Z", "android")).toBeNull();
    expect(tourToShow(tours, null, "2026-12-04T23:00:00Z", "android")).toBeNull();
    expect(tourToShow(tours, null, "2026-12-04T22:59:59Z", "android")?.id).toBe("2026-12-05");
  });

  it("shows only the newest one after several updates", () => {
    const two = [tour("2026-12-05", "2026-12-04T23:00:00Z"), tour("2027-01-10", "2027-01-10T00:00:00Z")];
    expect(tourToShow(two, null, OLD_ACCOUNT, "android")?.id).toBe("2027-01-10");
    expect(tourToShow(two, "2026-12-05", OLD_ACCOUNT, "android")?.id).toBe("2027-01-10");
    // A second tour on the same day sorts after the first.
    expect(tourToShow([...two, tour("2027-01-10b", "2027-01-10T12:00:00Z")], "2027-01-10", OLD_ACCOUNT, "web")?.id).toBe(
      "2027-01-10b",
    );
  });

  it("never shows an older tour again after going back to an older version", () => {
    expect(tourToShow(tours, "2027-01-10", OLD_ACCOUNT, "android")).toBeNull();
  });

  it("shows nothing when the tour has no cards for this platform", () => {
    expect(tourToShow([tour("2026-12-05", "2026-12-05T00:00:00Z", ["android"])], null, OLD_ACCOUNT, "web")).toBeNull();
    expect(tourToShow([], null, OLD_ACCOUNT, "android")).toBeNull();
  });

  it("errs on the side of showing it when the account date can't be read", () => {
    expect(tourToShow(tours, null, "", "android")?.id).toBe("2026-12-05");
  });
});

describe("cardsFor", () => {
  const december = TOURS[0];

  it("gives Android all five cards, with the notifications button", () => {
    const cards = cardsFor(december, "android");
    expect(cards.map((card) => card.id)).toEqual(["radar", "notes-plans", "notifications", "qr", "extras"]);
    const notifications = cards.find((card) => card.id === "notifications");
    expect(notifications?.action).toBe("turn-on-notifications");
    expect(notifications?.points).toHaveLength(3);
    expect(cards.find((card) => card.id === "extras")?.points).toHaveLength(4);
  });

  it("leaves out what the web version can't do and uses its own wording", () => {
    const cards = cardsFor(december, "web");
    expect(cards.map((card) => card.id)).toEqual(["radar", "notes-plans", "qr"]);
    const qr = cards.find((card) => card.id === "qr");
    expect(qr?.text).toContain("camera");
    expect(qr?.text).not.toContain("Scan QR code");
  });

  it("keeps Android-only points off the iPhone app", () => {
    const extras = cardsFor(december, "ios").find((card) => card.id === "extras");
    expect(extras?.points.map((point) => point.text).join(" ")).not.toContain("Show my building");
  });
});

describe("the Mensa and Wallet tour", () => {
  const tour = TOURS.find((t) => t.id === "2026-12-08");

  it("shows both new tabs everywhere", () => {
    for (const platform of PLATFORMS) {
      expect(tour && cardsFor(tour, platform).map((card) => card.id)).toEqual(["mensa", "wallet"]);
    }
  });

  it("says to type the library card number in everywhere (no camera scanning, #124)", () => {
    for (const platform of PLATFORMS) {
      const wallet = tour && cardsFor(tour, platform).find((card) => card.id === "wallet");
      expect(wallet?.text).toContain("Type");
      expect(wallet?.text).not.toContain("Scan");
    }
  });
});

describe("the campus number tour", () => {
  const tour = TOURS.find((t) => t.id === "2026-12-09");

  it("shows the campus card everywhere, after the Mensa and Wallet tour", () => {
    for (const platform of PLATFORMS) {
      expect(tour && cardsFor(tour, platform).map((card) => card.id)).toEqual(["campus"]);
    }
    expect(TOURS.findIndex((t) => t.id === "2026-12-09")).toBeGreaterThan(TOURS.findIndex((t) => t.id === "2026-12-08"));
  });
});

describe("the friends tour", () => {
  const tour = TOURS.find((t) => t.id === "2026-12-09b");

  it("has the campus card again for phones that missed it", () => {
    for (const platform of PLATFORMS) {
      // Opened from Settings, or on a phone that never showed the campus tour: both cards.
      expect(tour && cardsFor(tour, platform).map((card) => card.id)).toEqual(["campus", "friends"]);
      expect(tour && cardsFor(tour, platform, "2026-12-08").map((card) => card.id)).toEqual(["campus", "friends"]);
      // Already showed the campus tour (1.1.5): just friends.
      expect(tour && cardsFor(tour, platform, "2026-12-09").map((card) => card.id)).toEqual(["friends"]);
    }
  });
});

describe("the Everyone tour", () => {
  const tour = TOURS.find((t) => t.id === "2026-12-09c");

  it("has the friends card again for phones that missed it", () => {
    for (const platform of PLATFORMS) {
      expect(tour && cardsFor(tour, platform).map((card) => card.id)).toEqual(["friends", "everyone", "map"]);
      // Never opened 1.1.8 (friends): its card comes now.
      expect(tour && cardsFor(tour, platform, "2026-12-09").map((card) => card.id)).toEqual(["friends", "everyone", "map"]);
      // Already showed the friends tour: only the new cards.
      expect(tour && cardsFor(tour, platform, "2026-12-09b").map((card) => card.id)).toEqual(["everyone", "map"]);
    }
  });
});

describe("the events tour", () => {
  const tour = TOURS.find((t) => t.id === "2026-12-09d");

  it("has the earlier Dec 9 cards again for phones that missed them", () => {
    for (const platform of PLATFORMS) {
      expect(tour && cardsFor(tour, platform).map((card) => card.id)).toEqual(["friends", "everyone", "map", "events"]);
      // Never opened 1.1.13 (Everyone): its cards come now.
      expect(tour && cardsFor(tour, platform, "2026-12-09b").map((card) => card.id)).toEqual([
        "everyone",
        "map",
        "events",
      ]);
      // Already showed the Everyone tour: only the events.
      expect(tour && cardsFor(tour, platform, "2026-12-09c").map((card) => card.id)).toEqual(["events"]);
    }
  });
});

// The timetable card shows only while the planner is on (#227, parked by the owner on Dec 9).
const TIMETABLE = TIMETABLE_ENABLED ? ["timetable"] : [];

describe("the timetable tour", () => {
  const tour = TOURS.find((t) => t.id === "2026-12-09e");

  it("has the earlier Dec 9 cards again for phones that missed them", () => {
    for (const platform of PLATFORMS) {
      expect(tour && cardsFor(tour, platform).map((card) => card.id)).toEqual([
        "friends",
        "everyone",
        "map",
        "events",
        ...TIMETABLE,
      ]);
      // Friends' phones on 1.1.19 showed the Everyone tour: events (and the timetable).
      expect(tour && cardsFor(tour, platform, "2026-12-09c").map((card) => card.id)).toEqual(["events", ...TIMETABLE]);
      // Already showed the events tour: only the timetable.
      expect(tour && cardsFor(tour, platform, "2026-12-09d").map((card) => card.id)).toEqual(TIMETABLE);
    }
  });
});

describe("the Mensa ratings tour", () => {
  const tour = TOURS.find((t) => t.id === "2026-12-09f");

  it("has the earlier Dec 9 cards again for phones that missed them", () => {
    for (const platform of PLATFORMS) {
      expect(tour && cardsFor(tour, platform).map((card) => card.id)).toEqual([
        "friends",
        "everyone",
        "map",
        "events",
        ...TIMETABLE,
        "mensa-ratings",
      ]);
      // Friends' phones on 1.1.19 showed the Everyone tour: events, (timetable,) ratings.
      expect(tour && cardsFor(tour, platform, "2026-12-09c").map((card) => card.id)).toEqual([
        "events",
        ...TIMETABLE,
        "mensa-ratings",
      ]);
      // Already showed the timetable tour: only the ratings.
      expect(tour && cardsFor(tour, platform, "2026-12-09e").map((card) => card.id)).toEqual(["mensa-ratings"]);
    }
  });

  it("never shows the timetable card while the planner is parked", () => {
    if (TIMETABLE_ENABLED) {
      return;
    }
    for (const t of TOURS) {
      expect(t.cards.map((card) => card.id)).not.toContain("timetable");
    }
  });
});

describe("the more-events tour (#249)", () => {
  const tour = TOURS.find((t) => t.id === "2026-12-09g");

  it("brings the Mensa ratings card to phones that missed it", () => {
    for (const platform of PLATFORMS) {
      // Friends' phones on 1.1.27 showed the timetable tour (2026-12-09e).
      expect(tour && cardsFor(tour, platform, "2026-12-09e").map((card) => card.id)).toEqual([
        "mensa-ratings",
        "event-sources",
      ]);
      // Already showed the ratings tour: only the new card.
      expect(tour && cardsFor(tour, platform, "2026-12-09f").map((card) => card.id)).toEqual(["event-sources"]);
    }
  });
});

describe("the live campus tour (#282-#286)", () => {
  const tour = TOURS.find((t) => t.id === "2026-12-10");

  it("brings the more-events card to phones that missed it", () => {
    for (const platform of PLATFORMS) {
      expect(tour && cardsFor(tour, platform, "2026-12-09f").map((card) => card.id)).toEqual([
        "event-sources",
        "campus-live",
      ]);
      expect(tour && cardsFor(tour, platform, "2026-12-09g").map((card) => card.id)).toEqual(["campus-live"]);
    }
  });
});

describe("the tidy-up tour (#300, #294, #297)", () => {
  const tour = TOURS.find((t) => t.id === "2026-12-11");

  it("has two cards on where things moved, and no repeats of older cards", () => {
    for (const platform of PLATFORMS) {
      expect(tour && cardsFor(tour, platform, "2026-12-10").map((card) => card.id)).toEqual([
        "calmer-radar",
        "things-moved",
      ]);
      // Older cards talk about things that are gone (Mensa call, calendar chips).
      expect(tour && cardsFor(tour, platform, "2026-12-09c").map((card) => card.id)).toEqual([
        "calmer-radar",
        "things-moved",
      ]);
    }
  });
});

describe("the TUNE messages tour (#333)", () => {
  const tour = TOURS.find((t) => t.id === "2026-12-14");

  it("brings the Dec 11 cards again for phones that missed them", () => {
    // As it was when it was the newest tour (the photo tour came after it).
    const upTo = TOURS.slice(0, TOURS.findIndex((t) => t.id === "2026-12-14") + 1);
    for (const platform of ["android", "ios"] as const) {
      expect(tour && cardsFor(tour, platform, "2026-12-11").map((card) => card.id)).toEqual(["tune-messages"]);
      expect(tour && cardsFor(tour, platform, "2026-12-10").map((card) => card.id)).toEqual([
        "tune-messages",
        "calmer-radar",
        "things-moved",
      ]);
    }
    expect(tourToShow(upTo, "2026-12-11", OLD_ACCOUNT, "android")?.id).toBe("2026-12-14");
    expect(tourToShow(upTo, "2026-12-10", OLD_ACCOUNT, "ios")?.id).toBe("2026-12-14");
    expect(tourToShow(upTo, "2026-12-14", OLD_ACCOUNT, "android")).toBeNull();
  });

  it("has no TUNE card on the web version, which has no notifications", () => {
    expect(tour && cardsFor(tour, "web", "2026-12-11")).toEqual([]);
  });
});

describe("the profile photo tour (#321)", () => {
  it("is the newest tour, with one card, on every platform", () => {
    const tour = TOURS[TOURS.length - 1];
    expect(tour.cards.map((card) => card.id)).toEqual(["profile-photo"]);
    for (const platform of PLATFORMS) {
      expect(tourToShow(TOURS, "2026-12-14", OLD_ACCOUNT, platform)?.id).toBe(tour.id);
    }
    expect(tourToShow(TOURS, tour.id, OLD_ACCOUNT, "android")).toBeNull();
  });
});

describe("cards that came before (firstIn)", () => {
  const card = (id: string, firstIn?: string) => ({ id, art: "radar" as const, title: id, text: "Text", firstIn });
  const tours: Tour[] = [
    { id: "2027-01-10", since: "2027-01-10T00:00:00Z", cards: [card("a")] },
    { id: "2027-01-12", since: "2027-01-12T00:00:00Z", cards: [card("a", "2027-01-10"), card("b")] },
  ];

  it("are skipped only on phones that showed that tour or a newer one", () => {
    expect(cardsFor(tours[1], "android", null).map((c) => c.id)).toEqual(["a", "b"]);
    expect(cardsFor(tours[1], "android", "2026-12-09").map((c) => c.id)).toEqual(["a", "b"]);
    expect(cardsFor(tours[1], "android", "2027-01-10").map((c) => c.id)).toEqual(["b"]);
  });

  it("don't make a tour of only repeats open by itself", () => {
    const onlyRepeat: Tour[] = [tours[0], { ...tours[1], cards: [card("a", "2027-01-10")] }];
    expect(tourToShow(onlyRepeat, "2027-01-10", OLD_ACCOUNT, "android")).toBeNull();
    expect(tourToShow(onlyRepeat, null, OLD_ACCOUNT, "android")?.id).toBe("2027-01-12");
  });
});

describe("TOURS", () => {
  it("are in time order with unique ids", () => {
    const ids = TOURS.map((t) => t.id);
    expect([...ids].sort()).toEqual(ids);
    expect(new Set(ids).size).toBe(ids.length);
    TOURS.forEach((t) => expect(Number.isNaN(Date.parse(t.since))).toBe(false));
  });

  it.each(["en", "de"] as const)("stay short on every platform: 6 cards at most, each quick to read (%s)", (language) => {
    setLanguageForTests(language);
    for (const t of TOURS) {
      for (const platform of PLATFORMS) {
        const cards = cardsFor(t, platform);
        expect(cards.length).toBeLessThanOrEqual(6);
        for (const card of cards) {
          expect(card.title.length).toBeLessThanOrEqual(28);
          // Every card says something.
          expect(card.text !== null || card.points.length > 0).toBe(true);
          const words = [card.text ?? "", ...card.points.map((point) => point.text)].join(" ").split(/\s+/);
          expect(words.length).toBeLessThanOrEqual(45);
        }
        expect(new Set(cards.map((card) => card.id)).size).toBe(cards.length);
      }
    }
    setLanguageForTests("en");
  });

  // A new card needs its German in tour-strings.ts, with the same parts as the English one.
  it("have German for every card", () => {
    for (const t of TOURS) {
      for (const card of t.cards) {
        const german = GERMAN_TOUR_CARDS[card.id];
        expect({ card: card.id, hasGerman: german !== undefined }).toEqual({ card: card.id, hasGerman: true });
        expect(german.text !== undefined).toBe(card.text !== undefined);
        expect(german.webText !== undefined).toBe(card.webText !== undefined);
        expect(german.points?.length ?? 0).toBe(card.points?.length ?? 0);
      }
    }
  });

  it("show German cards when the app is in German", () => {
    setLanguageForTests("de");
    const cards = cardsFor(latestTour()!, "android");
    setLanguageForTests("en");
    expect(cards.map((card) => card.title)).toEqual(
      cards.map((card) => GERMAN_TOUR_CARDS[card.id].title),
    );
  });

  it("has a newest tour", () => {
    expect(latestTour()?.id).toBe(TOURS[TOURS.length - 1].id);
  });
});
