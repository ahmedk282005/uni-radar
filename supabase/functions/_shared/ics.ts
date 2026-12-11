// Reads an iCalendar (.ics) file, the format calendar apps subscribe to (#217): the AStA's public
// "All events" calendar. Plain functions without imports, so the app's unit tests (Jest) check
// them too (ics.test.ts next to this file), and the import-events Edge Function (Deno) uses the
// same file.
//
// Handles what public calendars actually contain: folded long lines, escaped text, all-day
// events, times in UTC, with a time zone (TZID) or "floating" (taken as German time), DURATION
// instead of an end, cancelled and private events (skipped), and repeating events (RRULE daily,
// weekly, monthly or yearly, with EXDATE for left-out dates and RECURRENCE-ID for one changed
// date). A repeat rule it doesn't understand gives only the first date rather than a guess.

export type CalendarEvent = {
  // Unique per date: the calendar's UID, plus "@<original start>" for a repeating event, so
  // "I'm going" stays with the right date even if that one date is moved.
  uid: string;
  title: string;
  description: string | null;
  location: string | null;
  url: string | null;
  startsAt: Date;
  endsAt: Date;
  allDay: boolean;
};

// TUHH is in Hamburg: dates without a usable time zone are German time.
export const DEFAULT_ZONE = "Europe/Berlin";

// The database's limits (campus_events).
const MAX_UID = 300;
const MAX_TITLE = 200;
const MAX_DESCRIPTION = 2000;
const MAX_LOCATION = 200;
const MAX_URL = 500;

const DAY_MS = 24 * 60 * 60 * 1000;
// An event without an end or a duration: assume two hours rather than a zero-length event that
// would be over the moment it starts.
const DEFAULT_LENGTH_MS = 2 * 60 * 60 * 1000;
// A repeat rule is followed at most this many steps, so a broken rule can't run forever.
const MAX_STEPS = 2000;

type ContentLine = { name: string; params: Record<string, string>; value: string };

// Wall-clock date and time; `zone` null means UTC.
type Moment = { y: number; m: number; d: number; hh: number; mi: number; ss: number };
type Start = { moment: Moment; zone: string | null; allDay: boolean };

// ---------------------------------------------------------------------------
// Lines and text
// ---------------------------------------------------------------------------

// Long lines are folded: a line break followed by a space or tab continues the line before.
function unfold(text: string): string[] {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/\n[ \t]/g, "")
    .split("\n")
    .filter((line) => line.trim() !== "");
}

// NAME;PARAM=value;PARAM="quoted:value":the value
function parseLine(line: string): ContentLine | null {
  let inQuotes = false;
  let colon = -1;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      inQuotes = !inQuotes;
    } else if (c === ":" && !inQuotes) {
      colon = i;
      break;
    }
  }
  if (colon <= 0) {
    return null;
  }
  const head = line.slice(0, colon);
  const value = line.slice(colon + 1);
  const parts: string[] = [];
  let current = "";
  inQuotes = false;
  for (const c of head) {
    if (c === '"') {
      inQuotes = !inQuotes;
      current += c;
    } else if (c === ";" && !inQuotes) {
      parts.push(current);
      current = "";
    } else {
      current += c;
    }
  }
  parts.push(current);
  const params: Record<string, string> = {};
  for (const part of parts.slice(1)) {
    const eq = part.indexOf("=");
    if (eq > 0) {
      params[part.slice(0, eq).toUpperCase()] = part.slice(eq + 1).replace(/^"|"$/g, "");
    }
  }
  return { name: parts[0].toUpperCase(), params, value };
}

// \n, \, \; and \\ are escapes in calendar text.
function unescapeText(value: string): string {
  return value.replace(/\\([nN,;\\])/g, (_, c: string) => (c === "n" || c === "N" ? "\n" : c));
}

// Some calendars put HTML into descriptions: keep the words, lose the tags. The app shows the
// result as plain text (never as HTML), but tags are still removed until none are left, so a
// nested one like "<scr<b>ipt>" can't survive. Entities ("&amp;", "&hellip;", "&#8211;") are
// decoded in plain text too, since TUHH's calendar writes them there, and in one pass, so
// "&amp;lt;" stays "&lt;" instead of turning into "<".
const ENTITIES: Record<string, string> = {
  nbsp: " ",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  amp: "&",
  hellip: "\u2026",
  ndash: "\u2013",
  mdash: "\u2014",
  bdquo: "\u201e",
  ldquo: "\u201c",
  rdquo: "\u201d",
  lsquo: "\u2018",
  rsquo: "\u2019",
  euro: "\u20ac",
  auml: "\u00e4",
  ouml: "\u00f6",
  uuml: "\u00fc",
  Auml: "\u00c4",
  Ouml: "\u00d6",
  Uuml: "\u00dc",
  szlig: "\u00df",
};

function decodeEntities(text: string): string {
  return text.replace(/&(#\d{1,7}|#[xX][0-9a-fA-F]{1,6}|[a-zA-Z]{2,8});/g, (whole, name: string) => {
    if (name.startsWith("#")) {
      const code = /^#[xX]/.test(name) ? parseInt(name.slice(2), 16) : Number(name.slice(1));
      const allowed = code === 9 || code === 10 || (code >= 32 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff));
      return allowed ? String.fromCodePoint(code) : whole;
    }
    return Object.prototype.hasOwnProperty.call(ENTITIES, name) ? ENTITIES[name] : whole;
  });
}

function withoutTags(html: string): string {
  let text = html;
  let before: string;
  do {
    before = text;
    text = text.replace(/<[^<>]*>/g, "");
  } while (text !== before);
  return text;
}

function plainText(value: string): string {
  let text = value;
  if (/<[a-z][^>]*>/i.test(text)) {
    text = withoutTags(text.replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|li|h[1-6])>/gi, "\n"));
  }
  return decodeEntities(text)
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function cut(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

function webLink(value: string | undefined): string | null {
  const link = value?.trim();
  return link && /^https?:\/\/\S+$/i.test(link) && link.length <= MAX_URL ? link : null;
}

// The first web link in a text, without a full stop or bracket stuck to its end.
function firstLink(text: string | null): string | null {
  const found = text?.match(/https?:\/\/[^\s<>"]+/i)?.[0].replace(/[.,;:!?)\]]+$/, "");
  return webLink(found);
}

// ---------------------------------------------------------------------------
// Time
// ---------------------------------------------------------------------------

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(zone: string): Intl.DateTimeFormat | null {
  const known = formatters.get(zone);
  if (known) {
    return known;
  }
  try {
    const made = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    formatters.set(zone, made);
    return made;
  } catch {
    // Not a zone this system knows (e.g. Outlook's "W. Europe Standard Time").
    return null;
  }
}

// German time without Intl: CET (UTC+1), and CEST (UTC+2) from the last Sunday of March to the
// last Sunday of October, switching at 01:00 UTC (the EU rule since 1996). The phone reads TUNE
// timetables with this file too (#227), and Hermes (the app's JavaScript engine) only has basic
// Intl support, so the one zone that matters here doesn't depend on it.
function lastSundayUtc(year: number, month: number): number {
  const lastDay = new Date(Date.UTC(year, month, 0));
  return Date.UTC(year, month - 1, lastDay.getUTCDate() - lastDay.getUTCDay(), 1);
}

export function germanOffsetMs(utcMs: number): number {
  const year = new Date(utcMs).getUTCFullYear();
  const summer = utcMs >= lastSundayUtc(year, 3) && utcMs < lastSundayUtc(year, 10);
  return (summer ? 2 : 1) * 60 * 60 * 1000;
}

// How far `zone` is ahead of UTC at the instant `utcMs`.
function zoneOffsetMs(zone: string, utcMs: number): number {
  if (zone === DEFAULT_ZONE) {
    return germanOffsetMs(utcMs);
  }
  const formatter = formatterFor(zone) ?? (formatterFor(DEFAULT_ZONE) as Intl.DateTimeFormat);
  const whole = Math.floor(utcMs / 1000) * 1000;
  const parts = formatter.formatToParts(new Date(whole));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const hour = get("hour") === 24 ? 0 : get("hour");
  return Date.UTC(get("year"), get("month") - 1, get("day"), hour, get("minute"), get("second")) - whole;
}

function wallMs(t: Moment): number {
  return Date.UTC(t.y, t.m - 1, t.d, t.hh, t.mi, t.ss);
}

// The instant a wall-clock time in `zone` (null = UTC) happens. Asking for the zone's offset
// twice gets the summer/winter time change right.
function toInstant(t: Moment, zone: string | null): number {
  const wall = wallMs(t);
  if (zone === null) {
    return wall;
  }
  const first = wall - zoneOffsetMs(zone, wall);
  return wall - zoneOffsetMs(zone, first);
}

function momentOf(ms: number): Moment {
  const date = new Date(ms);
  return {
    y: date.getUTCFullYear(),
    m: date.getUTCMonth() + 1,
    d: date.getUTCDate(),
    hh: date.getUTCHours(),
    mi: date.getUTCMinutes(),
    ss: date.getUTCSeconds(),
  };
}

function addDays(t: Moment, days: number): Moment {
  const moved = momentOf(wallMs({ ...t }) + days * DAY_MS);
  return { ...moved, hh: t.hh, mi: t.mi, ss: t.ss };
}

function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

// 0 = Monday … 6 = Sunday.
function weekday(t: Moment): number {
  return (new Date(Date.UTC(t.y, t.m - 1, t.d)).getUTCDay() + 6) % 7;
}

const WEEKDAYS = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];

function usableZone(tzid: string | undefined): string {
  const zone = tzid?.replace(/^\//, "").trim();
  return zone && zone !== DEFAULT_ZONE && formatterFor(zone) ? zone : DEFAULT_ZONE;
}

// One DTSTART/DTEND/EXDATE/RECURRENCE-ID value.
function parseStart(raw: string, params: Record<string, string>): Start | null {
  const value = raw.trim();
  const dateOnly = /^(\d{4})(\d{2})(\d{2})$/.exec(value);
  if (dateOnly) {
    const [y, m, d] = dateOnly.slice(1).map(Number);
    return { moment: { y, m, d, hh: 0, mi: 0, ss: 0 }, zone: DEFAULT_ZONE, allDay: true };
  }
  const dateTime = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/.exec(value);
  if (!dateTime || params.VALUE === "DATE") {
    return null;
  }
  const [y, m, d, hh, mi, ss] = dateTime.slice(1, 7).map(Number);
  const zone = dateTime[7] === "Z" ? null : usableZone(params.TZID);
  return { moment: { y, m, d, hh, mi, ss }, zone, allDay: false };
}

// P1D, PT2H30M, P1W … as milliseconds (calendar days count as 24 h, fine for event lengths).
function parseDuration(value: string): number | null {
  const match = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(value.trim());
  if (!match || value.trim() === "P" || value.trim().endsWith("T")) {
    return null;
  }
  const [, sign, w, d, h, m, s] = match;
  const ms =
    (Number(w ?? 0) * 7 + Number(d ?? 0)) * DAY_MS +
    (Number(h ?? 0) * 3600 + Number(m ?? 0) * 60 + Number(s ?? 0)) * 1000;
  return sign === "-" ? -ms : ms;
}

// ---------------------------------------------------------------------------
// Repeats
// ---------------------------------------------------------------------------

type Rule = {
  freq: "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";
  interval: number;
  count: number | null;
  untilMs: number | null;
  byDay: { ordinal: number; day: number }[];
  byMonthDay: number[];
};

const RULE_KEYS = new Set(["FREQ", "INTERVAL", "COUNT", "UNTIL", "BYDAY", "BYMONTHDAY", "WKST"]);

// null: no repeat, or one this file doesn't understand (then only the first date is used).
function parseRule(value: string, start: Start): Rule | null {
  const parts = new Map<string, string>();
  for (const pair of value.split(";")) {
    const [key, val] = pair.split("=");
    if (key && val !== undefined) {
      parts.set(key.toUpperCase(), val.toUpperCase());
    }
  }
  const freq = parts.get("FREQ");
  if (freq !== "DAILY" && freq !== "WEEKLY" && freq !== "MONTHLY" && freq !== "YEARLY") {
    return null;
  }
  if ([...parts.keys()].some((key) => !RULE_KEYS.has(key))) {
    return null;
  }
  const byDay: Rule["byDay"] = [];
  for (const item of (parts.get("BYDAY") ?? "").split(",").filter(Boolean)) {
    const match = /^([+-]?\d{1,2})?(MO|TU|WE|TH|FR|SA|SU)$/.exec(item);
    if (!match) {
      return null;
    }
    byDay.push({ ordinal: match[1] ? Number(match[1]) : 0, day: WEEKDAYS.indexOf(match[2]) });
  }
  const byMonthDay = (parts.get("BYMONTHDAY") ?? "").split(",").filter(Boolean).map(Number);
  if (byMonthDay.some((n) => !Number.isInteger(n) || n === 0 || Math.abs(n) > 31)) {
    return null;
  }
  let untilMs: number | null = null;
  const until = parts.get("UNTIL");
  if (until) {
    const parsed = parseStart(until, {});
    if (!parsed) {
      return null;
    }
    // A date-only UNTIL includes that whole day.
    untilMs = parsed.allDay
      ? toInstant(addDays(parsed.moment, 1), start.zone ?? DEFAULT_ZONE) - 1
      : toInstant(parsed.moment, parsed.zone);
  }
  const interval = Number(parts.get("INTERVAL") ?? "1");
  // TUHH's calendar writes a fractional COUNT for days across a clock change (82.041666666667 =
  // 82 days with one extra hour), so a COUNT is rounded instead of rejected.
  const count = parts.has("COUNT") ? Math.round(Number(parts.get("COUNT"))) : null;
  if (!Number.isInteger(interval) || interval < 1 || (count !== null && (!Number.isInteger(count) || count < 1))) {
    return null;
  }
  return { freq, interval, count, untilMs, byDay, byMonthDay };
}

// The dates of the n-th (1, 2, … or -1 = last) given weekday in a month, or of every one (0).
function weekdaysInMonth(y: number, m: number, day: number, ordinal: number): number[] {
  const days: number[] = [];
  for (let d = 1; d <= daysInMonth(y, m); d++) {
    if (weekday({ y, m, d, hh: 0, mi: 0, ss: 0 }) === day) {
      days.push(d);
    }
  }
  if (ordinal === 0) {
    return days;
  }
  const picked = ordinal > 0 ? days[ordinal - 1] : days[days.length + ordinal];
  return picked === undefined ? [] : [picked];
}

// The candidate dates of one step (a day, a week, a month or a year after the start), in order.
function datesOfStep(rule: Rule, first: Moment, step: number): Moment[] {
  const time = { hh: first.hh, mi: first.mi, ss: first.ss };
  if (rule.freq === "DAILY") {
    const day = addDays(first, step * rule.interval);
    const days = rule.byDay.map((b) => b.day);
    return days.length === 0 || days.includes(weekday(day)) ? [day] : [];
  }
  if (rule.freq === "WEEKLY") {
    const monday = addDays(first, step * 7 * rule.interval - weekday(first));
    const days = rule.byDay.length > 0 ? rule.byDay.map((b) => b.day) : [weekday(first)];
    return [...new Set(days)].sort((a, b) => a - b).map((day) => addDays(monday, day));
  }
  const months = rule.freq === "MONTHLY" ? step * rule.interval : step * 12 * rule.interval;
  const index = first.y * 12 + (first.m - 1) + months;
  const y = Math.floor(index / 12);
  const m = (index % 12) + 1;
  let days: number[];
  if (rule.byDay.length > 0) {
    days = rule.byDay.flatMap((b) => weekdaysInMonth(y, m, b.day, b.ordinal));
  } else if (rule.byMonthDay.length > 0) {
    const last = daysInMonth(y, m);
    days = rule.byMonthDay.map((n) => (n > 0 ? n : last + n + 1)).filter((n) => n >= 1 && n <= last);
  } else {
    days = first.d <= daysInMonth(y, m) ? [first.d] : [];
  }
  return [...new Set(days)].sort((a, b) => a - b).map((d) => ({ y, m, d, ...time }));
}

// The longest a step can last, for skipping steps that surely end before the window.
const LONGEST_STEP_DAYS = { DAILY: 1, WEEKLY: 7, MONTHLY: 31, YEARLY: 366 };

// Every start of a repeating event, as wall-clock moments, up to `untilMs`. Without a COUNT the
// steps that surely end before `fromMs` are skipped, so a weekly event that began years ago
// costs no more than a new one.
function repeats(rule: Rule, start: Start, fromMs: number, untilMs: number): Moment[] {
  const firstMs = toInstant(start.moment, start.zone);
  const lastMs = Math.min(untilMs, rule.untilMs ?? Number.POSITIVE_INFINITY);
  const found: Moment[] = [];
  const stepMs = LONGEST_STEP_DAYS[rule.freq] * rule.interval * DAY_MS + DAY_MS;
  const skip = rule.count === null && fromMs > firstMs ? Math.max(0, Math.floor((fromMs - firstMs) / stepMs) - 1) : 0;
  for (let step = skip; step < skip + MAX_STEPS; step++) {
    for (const moment of datesOfStep(rule, start.moment, step)) {
      const ms = toInstant(moment, start.zone);
      if (ms < firstMs) {
        continue;
      }
      if (ms > lastMs || (rule.count !== null && found.length >= rule.count)) {
        return found;
      }
      found.push(moment);
    }
  }
  return found;
}

// ---------------------------------------------------------------------------
// The calendar
// ---------------------------------------------------------------------------

type RawEvent = Map<string, ContentLine[]>;

function first(event: RawEvent, name: string): ContentLine | undefined {
  return event.get(name)?.[0];
}

function stamp(ms: number): string {
  return new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

// The events of a calendar that overlap the window, sorted by start, at most `max`.
export function parseCalendar(text: string, window: { from: Date; to: Date }, max = 500): CalendarEvent[] {
  // Collect the properties of each VEVENT, ignoring anything nested in it (reminders).
  const raw: RawEvent[] = [];
  const stack: string[] = [];
  let current: RawEvent | null = null;
  for (const line of unfold(text)) {
    const parsed = parseLine(line);
    if (!parsed) {
      continue;
    }
    if (parsed.name === "BEGIN") {
      stack.push(parsed.value.trim().toUpperCase());
      if (stack[stack.length - 1] === "VEVENT") {
        current = new Map();
      }
    } else if (parsed.name === "END") {
      if (stack.pop() === "VEVENT" && current) {
        raw.push(current);
        current = null;
      }
    } else if (current && stack[stack.length - 1] === "VEVENT") {
      const list = current.get(parsed.name) ?? [];
      list.push(parsed);
      current.set(parsed.name, list);
    }
  }

  // Changed single dates of a repeating event replace that date (by its original start).
  const changed = new Map<string, Set<number>>();
  for (const event of raw) {
    const uid = first(event, "UID")?.value.trim();
    const id = first(event, "RECURRENCE-ID");
    const original = id ? parseStart(id.value, id.params) : null;
    if (uid && original) {
      const set = changed.get(uid) ?? new Set<number>();
      set.add(toInstant(original.moment, original.zone));
      changed.set(uid, set);
    }
  }

  const fromMs = window.from.getTime();
  const toMs = window.to.getTime();
  const result: CalendarEvent[] = [];

  for (const event of raw) {
    const status = first(event, "STATUS")?.value.trim().toUpperCase();
    const privacy = first(event, "CLASS")?.value.trim().toUpperCase();
    if (status === "CANCELLED" || privacy === "PRIVATE" || privacy === "CONFIDENTIAL") {
      continue;
    }
    const title = plainText(unescapeText(first(event, "SUMMARY")?.value ?? ""));
    const startLine = first(event, "DTSTART");
    const start = startLine ? parseStart(startLine.value, startLine.params) : null;
    if (title === "" || !start) {
      continue;
    }
    const startMs = toInstant(start.moment, start.zone);

    // How long each date lasts: whole days for all-day events, a fixed time otherwise.
    const endLine = first(event, "DTEND");
    const end = endLine ? parseStart(endLine.value, endLine.params) : null;
    const durationLine = first(event, "DURATION");
    const duration = durationLine ? parseDuration(durationLine.value) : null;
    let lengthDays = 1;
    let lengthMs = DEFAULT_LENGTH_MS;
    if (start.allDay) {
      if (end?.allDay) {
        lengthDays = Math.max(1, Math.round((wallMs(end.moment) - wallMs(start.moment)) / DAY_MS));
      } else if (duration !== null) {
        lengthDays = Math.max(1, Math.round(duration / DAY_MS));
      }
    } else if (end && !end.allDay) {
      lengthMs = Math.max(0, toInstant(end.moment, end.zone) - startMs);
    } else if (duration !== null) {
      lengthMs = Math.max(0, duration);
    }

    const uid = cut(first(event, "UID")?.value.trim() || `${title}@${stamp(startMs)}`, MAX_UID - 17);
    const descriptionText = plainText(unescapeText(first(event, "DESCRIPTION")?.value ?? ""));
    const description = descriptionText === "" ? null : cut(descriptionText, MAX_DESCRIPTION);
    const locationText = plainText(unescapeText(first(event, "LOCATION")?.value ?? "")).replace(/\n+/g, ", ");
    const location = locationText === "" ? null : cut(locationText, MAX_LOCATION);
    const url = webLink(first(event, "URL")?.value) ?? firstLink(description);

    const occurrence = (moment: Moment, id: string, days = lengthDays): CalendarEvent => {
      const startsAt = toInstant(moment, start.zone);
      const endsAt = start.allDay ? toInstant(addDays(moment, days), start.zone) : startsAt + lengthMs;
      return {
        uid: id,
        title: cut(title.replace(/\n+/g, " "), MAX_TITLE),
        description,
        location,
        url,
        startsAt: new Date(startsAt),
        endsAt: new Date(endsAt),
        allDay: start.allDay,
      };
    };

    // A changed single date: its own entry, under the id of the date it replaces.
    const recurrenceLine = first(event, "RECURRENCE-ID");
    const recurrence = recurrenceLine ? parseStart(recurrenceLine.value, recurrenceLine.params) : null;
    if (recurrenceLine) {
      if (recurrence) {
        result.push(occurrence(start.moment, `${uid}@${stamp(toInstant(recurrence.moment, recurrence.zone))}`));
      }
      continue;
    }

    const ruleLine = first(event, "RRULE");
    const rule = ruleLine ? parseRule(ruleLine.value, start) : null;
    if (!rule) {
      result.push(occurrence(start.moment, uid));
      continue;
    }
    const skipped = new Set<number>(changed.get(uid) ?? []);
    for (const line of event.get("EXDATE") ?? []) {
      for (const value of line.value.split(",")) {
        const excluded = parseStart(value, line.params);
        if (excluded) {
          skipped.add(toInstant(excluded.moment, excluded.zone));
        }
      }
    }
    // A one-day, whole-day event repeated every day without a gap is one event over all those
    // days: TUHH writes exhibitions this way, and one row "until 1 Jan" beats a row per day.
    const everyDay = rule.freq === "DAILY" && rule.interval === 1 && rule.byDay.length === 0 && rule.byMonthDay.length === 0;
    const ends = rule.count !== null || rule.untilMs !== null;
    if (start.allDay && lengthDays === 1 && everyDay && ends && skipped.size === 0) {
      const days = repeats(rule, start, startMs, Number.POSITIVE_INFINITY).length;
      result.push(occurrence(start.moment, uid, Math.max(1, days)));
      continue;
    }
    for (const moment of repeats(rule, start, fromMs - lengthDays * DAY_MS - lengthMs, toMs)) {
      const ms = toInstant(moment, start.zone);
      if (!skipped.has(ms)) {
        result.push(occurrence(moment, `${uid}@${stamp(ms)}`));
      }
    }
  }

  return result
    .filter((e) => e.endsAt.getTime() > fromMs && e.startsAt.getTime() < toMs)
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime() || a.uid.localeCompare(b.uid))
    .slice(0, max);
}
