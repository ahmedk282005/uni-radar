// Pure rules for Mensa dish ratings (#245): reading the server's answer, changing the numbers
// on screen right after a tap, and which day can be rated. No network here, so it's all
// unit-tested. The database side (and why nobody's name is kept) is in
// supabase/migrations/…_mensa_ratings.sql.

import { dateKey } from "./menu";

// What everyone thought of one dish. Averages are rounded to one decimal by the server.
export type DishRating = {
  todayAverage: number | null;
  todayCount: number;
  // Your own stars today, 1-5, or null if you haven't rated it.
  myStars: number | null;
  // Earlier days with a dish of the same name, as anonymous totals.
  earlierAverage: number | null;
  earlierCount: number;
};

export const NO_RATING: DishRating = {
  todayAverage: null,
  todayCount: 0,
  myStars: null,
  earlierAverage: null,
  earlierCount: 0,
};

export const MAX_STARS = 5;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Postgres numerics come back as numbers or strings depending on the client: accept both.
function toNumber(value: unknown): number | null {
  const number = typeof value === "string" ? Number(value) : value;
  return typeof number === "number" && Number.isFinite(number) ? number : null;
}

// mensa_dish_ratings' rows → one entry per dish name. Rows that don't look right are skipped.
export function parseRatings(json: unknown): Map<string, DishRating> {
  const ratings = new Map<string, DishRating>();
  if (!Array.isArray(json)) {
    return ratings;
  }
  for (const row of json) {
    if (!isRecord(row) || typeof row.dish !== "string") continue;
    const myStars = toNumber(row.my_stars);
    ratings.set(row.dish, {
      todayAverage: toNumber(row.today_average),
      todayCount: toNumber(row.today_count) ?? 0,
      myStars: myStars !== null && myStars >= 1 && myStars <= MAX_STARS ? myStars : null,
      earlierAverage: toNumber(row.earlier_average),
      earlierCount: toNumber(row.earlier_count) ?? 0,
    });
  }
  return ratings;
}

// The numbers right after you tap, before the server answers: your old stars out, the new ones
// in (0 = taken back). The next load replaces this with the server's own numbers.
export function withMyStars(rating: DishRating, stars: number): DishRating {
  const oldTotal = (rating.todayAverage ?? 0) * rating.todayCount;
  const withoutMine = rating.myStars === null ? oldTotal : oldTotal - rating.myStars;
  const countWithoutMine = rating.todayCount - (rating.myStars === null ? 0 : 1);
  const total = withoutMine + (stars > 0 ? stars : 0);
  const count = countWithoutMine + (stars > 0 ? 1 : 0);
  return {
    ...rating,
    myStars: stars > 0 ? stars : null,
    todayCount: count,
    todayAverage: count > 0 ? Math.round((total / count) * 10) / 10 : null,
  };
}

// Tapping the star you already gave takes your rating back; any other star sets it.
export function starsAfterTap(myStars: number | null, tapped: number): number {
  return myStars === tapped ? 0 : tapped;
}

// Only today's dishes can be rated: you can't have eaten tomorrow's yet. (The server checks
// this too, with the Mensa's own time zone.)
export function canRate(dayKey: string, now: Date): boolean {
  return dayKey === dateKey(now);
}

// On a later day's menu, today's ratings are history too: "Last time" then counts them with the
// earlier days' (the averages are already rounded, so this one may be off by 0.1 at most).
export function asLastTime(rating: DishRating): DishRating {
  const today = rating.todayAverage !== null ? rating.todayAverage * rating.todayCount : 0;
  const earlier = rating.earlierAverage !== null ? rating.earlierAverage * rating.earlierCount : 0;
  const count = rating.todayCount + rating.earlierCount;
  return {
    ...NO_RATING,
    earlierAverage: count > 0 ? Math.round(((today + earlier) / count) * 10) / 10 : null,
    earlierCount: count,
  };
}

// The one number a dish shows in the list: everyone's stars for it so far, today's and earlier
// days' together (owner, Dec 11: one rating per dish, not today's and last time's side by side).
// null when nobody has rated it yet.
export function overallRating(rating: DishRating): { average: number; count: number } | null {
  const all = asLastTime(rating);
  return all.earlierAverage !== null && all.earlierCount > 0 ? { average: all.earlierAverage, count: all.earlierCount } : null;
}
