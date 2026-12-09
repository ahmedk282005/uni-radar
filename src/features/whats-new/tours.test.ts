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

  it("brings the campus card again, then friends, as the newest tour", () => {
    for (const platform of PLATFORMS) {
      expect(tour && cardsFor(tour, platform).map((card) => card.id)).toEqual(["campus", "friends"]);
    }
    expect(TOURS[TOURS.length - 1]).toBe(tour);
    // Friends get the campus number and friends in one promotion and only see the newest tour.
    expect(tourToShow(TOURS, "2026-12-08", OLD_ACCOUNT, "web")?.id).toBe("2026-12-09b");
    expect(tourToShow(TOURS, "2026-12-09", OLD_ACCOUNT, "android")?.id).toBe("2026-12-09b");
  });
});

describe("TOURS", () => {
  it("are in time order with unique ids", () => {
    const ids = TOURS.map((t) => t.id);
    expect([...ids].sort()).toEqual(ids);
    expect(new Set(ids).size).toBe(ids.length);
    TOURS.forEach((t) => expect(Number.isNaN(Date.parse(t.since))).toBe(false));
  });

  it("stay short on every platform: 6 cards at most, each quick to read", () => {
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
  });

  it("has a newest tour", () => {
    expect(latestTour()?.id).toBe(TOURS[TOURS.length - 1].id);
  });
});
