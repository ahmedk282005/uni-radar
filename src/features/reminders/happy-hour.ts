// Happy hour at the Studierendenwerk's places in Harburg (#220): in the last 15 minutes before
// closing, some things cost half. The times are data in the app; when the Studierendenwerk
// changes them (new semester, holidays), an OTA update changes them here.
//
// Source: stwhh.de, the pages of Cafeteria Harburg and Café insgrüne Harburg, checked Dec 9, 2026.

export type HappyHourPlace = "cafeteria" | "insgruene";

export const HAPPY_HOUR_PLACES: readonly HappyHourPlace[] = ["cafeteria", "insgruene"];

type PlaceTimes = {
  // When happy hour starts, per weekday (getDay(): 1 = Monday … 5 = Friday), "HH:MM". A weekday
  // that's missing is closed.
  weekly: Partial<Record<number, string>>;
  // Days that differ from the usual week, "2026-12-18" to "2026-12-18" (both included): another
  // start time, or null when closed.
  exceptions: { from: string; to: string; start: string | null }[];
};

export const HAPPY_HOUR_TIMES: Record<HappyHourPlace, PlaceTimes> = {
  // Cafeteria Harburg (Denickestraße 22): all self-service meals half price (salad, pasta and
  // vegetable bars, desserts, soups) "15 minutes before closing time". Open Mon–Thu until 16:00,
  // Fri until 15:30. The owner confirmed 15:15 (Dec 9, #220) and on Dec 11 that it's 15:15 on
  // Fridays too: the 14:45 we had worked out for Friday is the Mensa's time, not the Cafeteria's.
  cafeteria: {
    weekly: { 1: "15:15", 2: "15:15", 3: "15:15", 4: "15:15", 5: "15:15" },
    exceptions: [
      // Dec 18, 2026: open until 14:30 only.
      { from: "2026-12-18", to: "2026-12-18", start: "14:15" },
      { from: "2026-12-21", to: "2027-01-03", start: null },
    ],
  },
  // Café insgrüne Harburg (Eißendorfer Straße 38): snacks with toppings half price in the last
  // 15 minutes. Open Mon–Thu until 18:00, Fri until 17:00, so 17:45 / Fri 16:45 (owner
  // confirmed both on Dec 11).
  insgruene: {
    weekly: { 1: "17:45", 2: "17:45", 3: "17:45", 4: "17:45", 5: "16:45" },
    exceptions: [{ from: "2026-12-18", to: "2027-01-03", start: null }],
  },
};

// The reminder comes this long before happy hour starts.
export const HAPPY_HOUR_WARNING_MINUTES = 15;

function key(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

// Easter Sunday (Gregorian calendar, the "anonymous" algorithm), as [month, day].
function easter(year: number): [number, number] {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return [month, day];
}

// Public holidays in Hamburg, when everything of the Studierendenwerk is closed. Worked out per
// year, so the list never runs out.
export function hamburgHolidays(year: number): Set<string> {
  const [month, day] = easter(year);
  const easterSunday = new Date(year, month - 1, day);
  const fromEaster = (days: number) => {
    const date = new Date(easterSunday.getFullYear(), easterSunday.getMonth(), easterSunday.getDate() + days);
    return key(date.getFullYear(), date.getMonth() + 1, date.getDate());
  };
  return new Set([
    key(year, 1, 1), // New Year
    fromEaster(-2), // Good Friday
    fromEaster(1), // Easter Monday
    key(year, 5, 1), // Labour Day
    fromEaster(39), // Ascension Day
    fromEaster(50), // Whit Monday
    key(year, 10, 3), // German Unity Day
    key(year, 10, 31), // Reformation Day (Hamburg since 2018)
    key(year, 12, 25),
    key(year, 12, 26),
  ]);
}

// When happy hour starts at `place` on the day `dateKey` ("2026-12-10"), as [hour, minute], or
// null when it's closed that day.
export function happyHourStart(place: HappyHourPlace, dateKey: string): [number, number] | null {
  const [year, month, day] = dateKey.split("-").map(Number);
  if (hamburgHolidays(year).has(dateKey)) return null;
  const times = HAPPY_HOUR_TIMES[place];
  const exception = times.exceptions.find((range) => dateKey >= range.from && dateKey <= range.to);
  const start = exception !== undefined ? exception.start : times.weekly[new Date(year, month - 1, day).getDay()];
  if (start === null || start === undefined) return null;
  const [hour, minute] = start.split(":").map(Number);
  return [hour, minute];
}
