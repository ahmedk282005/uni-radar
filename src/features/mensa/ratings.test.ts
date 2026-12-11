import {
  asLastTime,
  canRate,
  NO_RATING,
  overallRating,
  parseRatings,
  starsAfterTap,
  withMyStars,
  type DishRating,
} from "./ratings";
import { mensaStrings } from "./strings";

const en = mensaStrings.en;
const de = mensaStrings.de as unknown as typeof en;

const rated = (extra: Partial<DishRating>): DishRating => ({ ...NO_RATING, ...extra });

describe("parseRatings", () => {
  it("reads the server's rows by dish name", () => {
    const ratings = parseRatings([
      { dish: "Currywurst", today_average: 4.3, today_count: 7, my_stars: 5, earlier_average: "3.9", earlier_count: 12 },
      { dish: "Korma", today_average: null, today_count: 0, my_stars: null, earlier_average: 4, earlier_count: 2 },
    ]);
    expect(ratings.get("Currywurst")).toEqual({
      todayAverage: 4.3,
      todayCount: 7,
      myStars: 5,
      earlierAverage: 3.9,
      earlierCount: 12,
    });
    expect(ratings.get("Korma")).toEqual(rated({ earlierAverage: 4, earlierCount: 2 }));
  });

  it("skips rows that don't look right and survives a strange answer", () => {
    expect(parseRatings(null).size).toBe(0);
    expect(parseRatings({ dish: "x" }).size).toBe(0);
    expect(parseRatings([{ today_count: 1 }, "x"]).size).toBe(0);
    expect(parseRatings([{ dish: "x", my_stars: 9 }]).get("x")?.myStars).toBeNull();
  });
});

describe("withMyStars", () => {
  it("adds a first rating", () => {
    expect(withMyStars(NO_RATING, 4)).toEqual(rated({ todayAverage: 4, todayCount: 1, myStars: 4 }));
  });

  it("adds yours to other people's", () => {
    expect(withMyStars(rated({ todayAverage: 3, todayCount: 2 }), 5)).toEqual(
      rated({ todayAverage: 3.7, todayCount: 3, myStars: 5 }),
    );
  });

  it("replaces your earlier stars instead of counting you twice", () => {
    expect(withMyStars(rated({ todayAverage: 3, todayCount: 2, myStars: 2 }), 4)).toEqual(
      rated({ todayAverage: 4, todayCount: 2, myStars: 4 }),
    );
  });

  it("takes your rating back with 0", () => {
    expect(withMyStars(rated({ todayAverage: 3, todayCount: 2, myStars: 2 }), 0)).toEqual(
      rated({ todayAverage: 4, todayCount: 1, myStars: null }),
    );
    expect(withMyStars(rated({ todayAverage: 5, todayCount: 1, myStars: 5 }), 0)).toEqual(NO_RATING);
  });

  it("leaves last time's numbers alone", () => {
    expect(withMyStars(rated({ earlierAverage: 2.5, earlierCount: 4 }), 5).earlierAverage).toBe(2.5);
  });
});

describe("starsAfterTap", () => {
  it("sets the tapped stars, or takes them back when tapped again", () => {
    expect(starsAfterTap(null, 3)).toBe(3);
    expect(starsAfterTap(3, 5)).toBe(5);
    expect(starsAfterTap(3, 3)).toBe(0);
  });
});

describe("canRate", () => {
  it("only today's menu", () => {
    const now = new Date(2026, 11, 9, 12, 30);
    expect(canRate("2026-12-09", now)).toBe(true);
    expect(canRate("2026-12-10", now)).toBe(false);
    expect(canRate("2026-12-08", now)).toBe(false);
  });
});

describe("rating texts", () => {
  it("writes averages the local way", () => {
    expect(en.average(4)).toBe("4.0");
    expect(de.average(4.3)).toBe("4,3");
  });

  it("counts in both languages", () => {
    expect(en.ratings(1)).toBe("1 rating");
    expect(en.ratings(7)).toBe("7 ratings");
    expect(de.ratings(1)).toBe("1 Bewertung");
    expect(de.ratings(7)).toBe("7 Bewertungen");
    expect(de.ratingLabel("4,3", 1)).toContain("einer Person");
    expect(en.ratingLabel("4.3", 7)).toBe("Rated 4.3 out of 5 by 7 people.");
  });
});

describe("asLastTime", () => {
  it("counts today's ratings as history on a later day's menu", () => {
    expect(asLastTime(rated({ todayAverage: 4, todayCount: 2, myStars: 4, earlierAverage: 3, earlierCount: 2 }))).toEqual(
      rated({ earlierAverage: 3.5, earlierCount: 4 }),
    );
    expect(asLastTime(rated({ todayAverage: 5, todayCount: 1 }))).toEqual(rated({ earlierAverage: 5, earlierCount: 1 }));
    expect(asLastTime(NO_RATING)).toEqual(NO_RATING);
  });
});

describe("overallRating", () => {
  it("is one number for today's and earlier days' stars together", () => {
    expect(overallRating(rated({ todayAverage: 4, todayCount: 2, earlierAverage: 3, earlierCount: 2 }))).toEqual({
      average: 3.5,
      count: 4,
    });
    expect(overallRating(rated({ earlierAverage: 4.2, earlierCount: 12 }))).toEqual({ average: 4.2, count: 12 });
  });

  it("is null before anyone rated the dish", () => {
    expect(overallRating(NO_RATING)).toBeNull();
  });
});
