// Usual uni days (#120): the weekdays someone is usually at uni, picked by hand. Pure rules for
// reading, changing and wording them, so they're unit-tested.

// 1 = Monday … 5 = Friday, the same numbers as JavaScript's getDay() and the database column.
export type Weekday = 1 | 2 | 3 | 4 | 5;

export const WEEKDAYS: { day: Weekday; short: string; long: string }[] = [
  { day: 1, short: "Mon", long: "Monday" },
  { day: 2, short: "Tue", long: "Tuesday" },
  { day: 3, short: "Wed", long: "Wednesday" },
  { day: 4, short: "Thu", long: "Thursday" },
  { day: 5, short: "Fri", long: "Friday" },
];

function isWeekday(value: unknown): value is Weekday {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}

// The database's `usual_days` as the app uses it: weekdays only, sorted, each once. Anything
// else (missing column on an older query, a stray value) becomes "not set" rather than an error.
export function parseUsualDays(value: unknown): Weekday[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return [...new Set(value.filter(isWeekday))].sort((a, b) => a - b);
}

// A tap on a day chip: adds it or takes it away, keeping the order Mon → Fri.
export function toggleDay(days: Weekday[], day: Weekday): Weekday[] {
  const next = days.includes(day) ? days.filter((d) => d !== day) : [...days, day];
  return next.sort((a, b) => a - b);
}

// The line under a name on a group page: "Usually Tue, Thu", "Usually every weekday", or nothing.
export function usualDaysText(days: Weekday[]): string | null {
  if (days.length === 0) {
    return null;
  }
  if (days.length === WEEKDAYS.length) {
    return "Usually every weekday";
  }
  const names = WEEKDAYS.filter((w) => days.includes(w.day)).map((w) => w.short);
  return `Usually ${names.join(", ")}`;
}

// The same for a screen reader, with whole day names: "Usually at uni on Tuesday and Thursday".
export function usualDaysSpoken(days: Weekday[]): string | null {
  if (days.length === 0) {
    return null;
  }
  if (days.length === WEEKDAYS.length) {
    return "Usually at uni every weekday";
  }
  const names = WEEKDAYS.filter((w) => days.includes(w.day)).map((w) => w.long);
  const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  return `Usually at uni on ${list}`;
}
