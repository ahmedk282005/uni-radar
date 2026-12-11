// Which reminders the phone should have waiting (#220): pure rules, no expo-notifications, so
// they're unit-tested. reminders.ts hands the result to the phone. The Mensa reminder at 11:00
// (#219) was removed on the owner's wish (Dec 11, #297); happy hour is the only kind left.
import { dateKey } from "@/features/mensa/menu";
import { strings } from "@/lib/i18n/strings";

import { HAPPY_HOUR_PLACES, HAPPY_HOUR_WARNING_MINUTES, happyHourStart, type HappyHourPlace } from "./happy-hour";
import { reminderStrings } from "./strings";

// Every reminder's id starts with this, so rescheduling can take back exactly ours and nothing
// else the phone may have waiting.
export const REMINDER_ID_PREFIX = "reminder-";

// The phone gets at most this many reminders at once. iPhones keep only 64 waiting per app, and
// the app reschedules on every open anyway.
export const MAX_REMINDERS = 30;

export const HAPPY_HOUR_REMINDER_KIND = "happy-hour";

// Happy hour reminders are set this many days ahead (weekdays only, so about 10 per place).
const HAPPY_HOUR_DAYS_AHEAD = 14;

export type ReminderSettings = {
  // Happy hour reminders on or off, always for both places (#220). The owner dropped the choice
  // of places on Dec 11: whoever wants happy hour wants it wherever it is.
  happyHour: boolean;
};

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = { happyHour: false };

export type Reminder = {
  id: string;
  at: Date;
  title: string;
  body: string;
  kind: string;
};

function atTime(key: string, hour: number, minute: number): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day, hour, minute);
}

// "15:15"
function clock(hour: number, minute: number): string {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

// One reminder 15 minutes before happy hour, per chosen place and open day, from today on.
export function happyHourReminders(places: readonly HappyHourPlace[], now: Date): Reminder[] {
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
      });
    }
  }
  return reminders;
}

// Everything that should be waiting on the phone right now: only what's still ahead (a minute's
// margin, so one isn't scheduled for a moment that passes while scheduling), soonest first.
export function planReminders(settings: ReminderSettings, now: Date): Reminder[] {
  return (settings.happyHour ? happyHourReminders(HAPPY_HOUR_PLACES, now) : [])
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
    const saved = "happyHour" in value ? value.happyHour : false;
    // Before Dec 11 this was a list of places: any place in it means the reminder was on. A saved
    // `mensa` switch from before #297 is simply ignored.
    const isOn =
      saved === true || (Array.isArray(saved) && HAPPY_HOUR_PLACES.some((place) => saved.includes(place)));
    return { happyHour: isOn };
  } catch {
    return DEFAULT_REMINDER_SETTINGS;
  }
}
