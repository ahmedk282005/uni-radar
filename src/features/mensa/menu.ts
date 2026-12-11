import { strings } from "@/lib/i18n/strings";

import { mensaStrings } from "./strings";
import type { Meal, MenuDay } from "./types";

// Pure rules for the Mensa tab (#28): reading OpenMensa's answer, which day to show first, and
// how dishes and prices are written. No network or storage here, so it's all unit-tested.

// The Mensa serves lunch until about 14:30. After 15:00 today's menu is no use for deciding
// where to eat, so the tab opens on the next day instead (today stays one tap away).
export const LUNCH_OVER_HOUR = 15;

// A fresh menu at most once an hour: dishes hardly change during the day, and OpenMensa itself
// only reads the Studierendenwerk's site a few times a day.
export const REFRESH_AFTER_MS = 60 * 60 * 1000;

// "2026-12-08" for the phone's local day (not UTC: just after midnight UTC is still "yesterday"
// in some time zones and already "tomorrow" in Germany).
export function dateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// "2026-12-08" → a Date at local midnight of that day.
function dateFromKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

// Whole days from `now`'s day to `key`'s day (0 = today, 1 = tomorrow). Rounded, because a
// day with a clock change is 23 or 25 hours long.
function daysAhead(key: string, now: Date): number {
  const today = dateFromKey(dateKey(now));
  return Math.round((dateFromKey(key).getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseMeal(value: unknown): Meal | null {
  if (!isRecord(value) || typeof value.id !== "number" || typeof value.name !== "string") {
    return null;
  }
  const prices = isRecord(value.prices) ? value.prices : {};
  const notes = Array.isArray(value.notes)
    ? value.notes.filter((note): note is string => typeof note === "string")
    : [];
  return {
    id: value.id,
    name: value.name.trim(),
    category: typeof value.category === "string" ? value.category.trim() : "",
    studentPrice: typeof prices.students === "number" ? prices.students : null,
    notes,
  };
}

// OpenMensa's `/canteens/:id/meals` answer: a list of days, each with its dishes. Anything that
// doesn't look like a day or a dish is skipped rather than breaking the whole menu, since the
// feed is written by a volunteer's parser and may change.
export function parseMenuDays(json: unknown): MenuDay[] {
  if (!Array.isArray(json)) {
    throw new Error(strings(mensaStrings).unexpectedFormat);
  }
  const days: MenuDay[] = [];
  for (const value of json) {
    if (!isRecord(value) || typeof value.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value.date)) {
      continue;
    }
    const meals = Array.isArray(value.meals)
      ? value.meals.map(parseMeal).filter((meal): meal is Meal => meal !== null)
      : [];
    days.push({ date: value.date, closed: value.closed === true, meals });
  }
  return days;
}

// The days worth showing: today and later, open, with at least one dish, in date order.
export function upcomingDays(days: MenuDay[], now: Date): MenuDay[] {
  const today = dateKey(now);
  return days
    .filter((day) => day.date >= today && !day.closed && day.meals.length > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
}

// The day the tab opens on: today until lunch is over, then the next day with a menu. Only
// today left (e.g. Friday afternoon before the next week's menu is out) → still today.
// `days` must come from upcomingDays.
export function defaultDayKey(days: MenuDay[], now: Date): string | null {
  if (days.length === 0) {
    return null;
  }
  const today = dateKey(now);
  if (days[0].date === today && now.getHours() >= LUNCH_OVER_HOUR && days.length > 1) {
    return days[1].date;
  }
  return days[0].date;
}

// The big line above the dishes (#294): "Today", "Tomorrow", or the weekday ("Friday"). The
// arrows next to it step through the days, so the tab needs no second row of chips under
// Events / Mensa / Study spaces.
export function dayHeadline(key: string, now: Date): string {
  const s = strings(mensaStrings);
  const ahead = daysAhead(key, now);
  if (ahead === 0) return s.today;
  if (ahead === 1) return s.tomorrow;
  return s.weekday(dateFromKey(key).getDay());
}

// The small date under it: "Tuesday 8.12." under "Today" or "Tomorrow", just "11.12." under a
// weekday that's already named.
export function dayDateLine(key: string, now: Date): string {
  const ahead = daysAhead(key, now);
  const date = dateFromKey(key);
  return ahead <= 1 ? dayTitle(key) : `${date.getDate()}.${date.getMonth() + 1}.`;
}

// "Tuesday 8.12.".
export function dayTitle(key: string): string {
  const date = dateFromKey(key);
  return `${strings(mensaStrings).weekday(date.getDay())} ${date.getDate()}.${date.getMonth() + 1}.`;
}

// Short marks in brackets inside a dish's name, "(Mi,Sf,GlW,GlG)": the Studierendenwerk's codes
// for allergens and additives. Up to 4 letters or digits each, so a real word in brackets stays.
const CODE_GROUP = /\s*\(\s*([A-Za-z0-9]{1,4}(?:\s*,\s*[A-Za-z0-9]{1,4})*)\s*\)/g;

// The dish's name to read: without the code brackets, and with the feed's stray spaces before
// commas tidied ("Leberkäse , Zwiebelsoße" → "Leberkäse, Zwiebelsoße").
export function mealTitle(meal: Meal): string {
  return meal.name
    .replace(CODE_GROUP, "")
    .replace(/\s+,/g, ",")
    .replace(/\s{2,}/g, " ")
    .replace(/,\s*$/, "")
    .trim();
}

// The codes taken out of the name, each once, in order ("Mi", "Sf", "GlW", "GlG"). Shown in the
// small print: for some dishes they're the only allergen information the feed has.
export function mealCodes(meal: Meal): string[] {
  const codes: string[] = [];
  for (const match of meal.name.matchAll(CODE_GROUP)) {
    for (const code of match[1].split(",")) {
      const trimmed = code.trim();
      if (!codes.includes(trimmed)) codes.push(trimmed);
    }
  }
  return codes;
}

// Pasta, vegetable and salad bars ("Pastabar", "Gemüsebar") are sides at under a euro: they go
// below the main dishes, in a compact list.
export function isSide(meal: Meal): boolean {
  return /bar$/i.test(meal.category);
}

export function splitMeals(meals: Meal[]): { mains: Meal[]; sides: Meal[] } {
  return { mains: meals.filter((meal) => !isSide(meal)), sides: meals.filter(isSide) };
}

// "2,20 €", the way German menus write it. null when the menu has no price.
export function formatPrice(price: number | null): string | null {
  if (price === null || !Number.isFinite(price)) {
    return null;
  }
  return `${price.toFixed(2).replace(".", ",")} €`;
}

export type Diet = "vegan" | "vegetarian";

const DIET_NOTES: Record<string, Diet> = { vegan: "vegan", vegetarisch: "vegetarian" };

// Vegan beats vegetarian if a dish carries both labels.
export function dietOf(meal: Meal): Diet | null {
  const diets = meal.notes.map((note) => DIET_NOTES[note.trim().toLowerCase()]);
  if (diets.includes("vegan")) return "vegan";
  if (diets.includes("vegetarian")) return "vegetarian";
  return null;
}

// "Vegan", "Vegetarian", in the app's language.
export function dietLabel(diet: Diet): string {
  return strings(mensaStrings).diet(diet);
}

// The labels that aren't the diet (allergens, additives, "Schwein"), word for word as the
// Studierendenwerk writes them: for allergies, an exact German label beats a loose translation.
export function otherNotes(meal: Meal): string[] {
  return meal.notes.filter((note) => DIET_NOTES[note.trim().toLowerCase()] === undefined);
}

// The small print under a dish: every other label, then the codes from its name.
export function smallPrint(meal: Meal): string | null {
  const codes = mealCodes(meal);
  const parts = [...otherNotes(meal), ...(codes.length > 0 ? [strings(mensaStrings).codes(codes.join(", "))] : [])];
  return parts.length > 0 ? parts.join(" · ") : null;
}

// Load the menu again? Yes without one, once it's an hour old, and on a new day.
export function needsRefresh(fetchedAt: Date | null, now: Date): boolean {
  if (fetchedAt === null) {
    return true;
  }
  return now.getTime() - fetchedAt.getTime() >= REFRESH_AFTER_MS || dateKey(fetchedAt) !== dateKey(now);
}
