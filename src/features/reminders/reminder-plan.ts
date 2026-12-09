// Which reminders the phone should have waiting (#219): pure rules, no expo-notifications, so
// they're unit-tested. reminders.ts hands the result to the phone.
import { dateKey, mealTitle, splitMeals } from "@/features/mensa/menu";
import type { MenuDay } from "@/features/mensa/types";
import { strings } from "@/lib/i18n/strings";

import { HAPPY_HOUR_PLACES, HAPPY_HOUR_WARNING_MINUTES, happyHourStart, type HappyHourPlace } from "./happy-hour";
import { reminderStrings } from "./strings";

// Every reminder's id starts with this, so rescheduling can take back exactly ours and nothing
// else the phone may have waiting.
export const REMINDER_ID_PREFIX = "reminder-";

// The Mensa reminder's notification: `kind` in its data, and the button under it.
export const MENSA_REMINDER_KIND = "mensa";
export const LUNCH_CATEGORY = "mensa-lunch";
export const LUNCH_BUTTON = "lunch-plan";

// 11:00: an hour before most people go, early enough to make a plan for 12:00.
export const MENSA_REMINDER_HOUR = 11;

// Dish names can be long ("Hähnchenbrust mit Kräuterkruste, Rahmsoße und Reis"); notifications
// cut off long lines anyway, so each name is cut short after a whole word, with "…".
const MAX_DISH_LENGTH = 45;
const MAX_OTHER_DISHES = 2;

// The phone gets at most this many reminders at once. iPhones keep only 64 waiting per app, and
// the app reschedules on every open anyway.
export const MAX_REMINDERS = 30;

export const HAPPY_HOUR_REMINDER_KIND = "happy-hour";

// Happy hour reminders are set this many days ahead (weekdays only, so about 10 per place).
const HAPPY_HOUR_DAYS_AHEAD = 14;

export type ReminderSettings = {
  mensa: boolean;
  // The places to remind about; none = happy hour reminders off (#220).
  happyHour: HappyHourPlace[];
};

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = { mensa: false, happyHour: [] };

export type Reminder = {
  id: string;
  at: Date;
  title: string;
  body: string;
  kind: string;
  // The buttons under it (registered in reminders.ts), if any.
  categoryId: string | null;
};

function shorten(text: string): string {
  if (text.length <= MAX_DISH_LENGTH) return text;
  const cut = text.slice(0, MAX_DISH_LENGTH - 1);
  const lastSpace = cut.lastIndexOf(" ");
  const words = lastSpace > MAX_DISH_LENGTH / 2 ? cut.slice(0, lastSpace) : cut;
  return `${words.replace(/[\s,;]+$/, "")}…`;
}

function atTime(key: string, hour: number, minute: number): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day, hour, minute);
}

// One reminder at 11:00 for each day the saved menu has dishes for: weekends, holidays and closed
// days have none, so they get no reminder without the app having to know about them.
export function mensaReminders(days: MenuDay[]): Reminder[] {
  const s = strings(reminderStrings);
  const reminders: Reminder[] = [];
  for (const day of days) {
    if (day.closed) continue;
    // Main dishes first; a day with only the pasta and vegetable bars still says what's there.
    const { mains, sides } = splitMeals(day.meals);
    const names = [...mains, ...sides].map((meal) => shorten(mealTitle(meal))).filter((name) => name !== "");
    if (names.length === 0) continue;
    const others = names.slice(1, 1 + MAX_OTHER_DISHES);
    reminders.push({
      id: `${REMINDER_ID_PREFIX}mensa-${day.date}`,
      at: atTime(day.date, MENSA_REMINDER_HOUR, 0),
      title: s.mensaTitle(names[0]),
      body: others.length > 0 ? s.mensaAlso(others.join(" · ")) : s.whosComingToLunch,
      kind: MENSA_REMINDER_KIND,
      categoryId: LUNCH_CATEGORY,
    });
  }
  return reminders;
}

// "15:15"
function clock(hour: number, minute: number): string {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

// One reminder 15 minutes before happy hour, per chosen place and open day, from today on.
export function happyHourReminders(places: HappyHourPlace[], now: Date): Reminder[] {
  const s = strings(reminderStrings);
  const reminders: Reminder[] = [];
  for (let ahead = 0; ahead < HAPPY_HOUR_DAYS_AHEAD; ahead++) {
    const day = dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + ahead));
    for (const place of HAPPY_HOUR_PLACES) {
      if (!places.includes(place)) continue;
      const start = happyHourStart(place, day);
      if (start === null) continue;
      const [hour, minute] = start;
      reminders.push({
        id: `${REMINDER_ID_PREFIX}happy-${place}-${day}`,
        at: atTime(day, hour, minute - HAPPY_HOUR_WARNING_MINUTES),
        title: s.happyHourTitle(place),
        body: s.happyHourBody(place, clock(hour, minute)),
        kind: HAPPY_HOUR_REMINDER_KIND,
        categoryId: null,
      });
    }
  }
  return reminders;
}

// Everything that should be waiting on the phone right now: only what's still ahead (a minute's
// margin, so one isn't scheduled for a moment that passes while scheduling), soonest first.
export function planReminders(settings: ReminderSettings, menuDays: MenuDay[], now: Date): Reminder[] {
  const today = dateKey(now);
  const all = [
    ...(settings.mensa ? mensaReminders(menuDays.filter((day) => day.date >= today)) : []),
    ...happyHourReminders(settings.happyHour, now),
  ];
  return all
    .filter((reminder) => reminder.at.getTime() > now.getTime() + 60 * 1000)
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MAX_REMINDERS);
}

// Parses what reminder-settings.ts stored. Anything unreadable counts as everything off: a
// reminder nobody asked for is worse than a missing one.
export function parseReminderSettings(stored: string | null): ReminderSettings {
  if (stored === null) return DEFAULT_REMINDER_SETTINGS;
  try {
    const value: unknown = JSON.parse(stored);
    if (typeof value !== "object" || value === null) return DEFAULT_REMINDER_SETTINGS;
    const places = "happyHour" in value && Array.isArray(value.happyHour) ? value.happyHour : [];
    return {
      mensa: "mensa" in value && value.mensa === true,
      happyHour: HAPPY_HOUR_PLACES.filter((place) => places.includes(place)),
    };
  } catch {
    return DEFAULT_REMINDER_SETTINGS;
  }
}
