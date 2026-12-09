// The course planner's rules (#227): turning a TUNE calendar into the courses shown on the
// Wallet tab, which day to show first, and where a tap on a course goes. No network or storage
// here, so it's all unit-tested. The calendar reader is the one the server uses for campus events
// (#217): plain functions without imports, so the app can use the same file.
import { parseCalendar } from "../../../supabase/functions/_shared/ics";

import { STUD_IP_MY_COURSES_URL } from "@/features/uni-links/uni-links";

// One date of a course: a lecture, a Gruppenübung, a lab. Times are milliseconds (stored as
// JSON on the phone).
export type Lesson = {
  // The calendar's id for that date, unique within the timetable.
  id: string;
  title: string;
  location: string | null;
  start: number;
  end: number;
  // A web link the calendar gave for it (e.g. the course in TUNE or Stud.IP), if any.
  link: string | null;
};

const DAY_MS = 24 * 60 * 60 * 1000;

// A semester is about six months; read the calendar that far ahead.
const LOOK_AHEAD_DAYS = 200;
// A full timetable has a few hundred dates; this stops a huge calendar from filling the phone.
export const MAX_LESSONS = 3000;
// Calendar files are small (a semester is well under 1 MB).
export const MAX_CALENDAR_BYTES = 5 * 1024 * 1024;

// Chips: the next days with courses, up to two weeks ahead (a lecture-free week in between
// still shows the week after).
const CHIP_DAYS_AHEAD = 14;
const MAX_CHIPS = 7;

// A calendar link is fetched again when it's this old (when the Wallet tab opens).
export const REFRESH_AFTER_MS = 6 * 60 * 60 * 1000;

// ---------------------------------------------------------------------------
// Reading the calendar
// ---------------------------------------------------------------------------

// Calendar files come as UTF-8, sometimes with a byte-order mark, and some campus systems write
// UTF-16 (TU Darmstadt's says so). Decoded by hand: Hermes, the app's JavaScript engine, has no
// TextDecoder for UTF-16.
export function decodeCalendarBytes(bytes: Uint8Array): string {
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return decodeUtf16(bytes.subarray(2), true);
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return decodeUtf16(bytes.subarray(2), false);
  }
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return decodeUtf8(bytes.subarray(3));
  }
  // UTF-16 without a mark: every other byte of "BEGIN" is a zero.
  if (bytes.length >= 4 && bytes[0] !== 0 && bytes[1] === 0 && bytes[3] === 0) {
    return decodeUtf16(bytes, true);
  }
  if (bytes.length >= 4 && bytes[0] === 0 && bytes[2] === 0 && bytes[1] !== 0) {
    return decodeUtf16(bytes, false);
  }
  return decodeUtf8(bytes);
}

function decodeUtf16(bytes: Uint8Array, littleEndian: boolean): string {
  const units: number[] = [];
  for (let i = 0; i + 1 < bytes.length; i += 2) {
    units.push(littleEndian ? bytes[i] | (bytes[i + 1] << 8) : (bytes[i] << 8) | bytes[i + 1]);
  }
  return fromCodeUnits(units);
}

// Invalid bytes become U+FFFD instead of stopping the import.
function decodeUtf8(bytes: Uint8Array): string {
  const units: number[] = [];
  let i = 0;
  while (i < bytes.length) {
    const b = bytes[i];
    let code = 0xfffd;
    let length = 1;
    if (b < 0x80) {
      code = b;
    } else if (b >= 0xc2 && b < 0xe0) {
      length = 2;
    } else if (b >= 0xe0 && b < 0xf0) {
      length = 3;
    } else if (b >= 0xf0 && b < 0xf5) {
      length = 4;
    }
    if (length > 1) {
      let value = b & (0xff >> (length + 1));
      let ok = i + length <= bytes.length;
      for (let k = 1; ok && k < length; k++) {
        const next = bytes[i + k];
        ok = (next & 0xc0) === 0x80;
        value = (value << 6) | (next & 0x3f);
      }
      const tooSmall = (length === 3 && value < 0x800) || (length === 4 && value < 0x10000);
      if (!ok || tooSmall || value > 0x10ffff || (value >= 0xd800 && value < 0xe000)) {
        length = 1;
      } else {
        code = value;
      }
    }
    if (code >= 0x10000) {
      code -= 0x10000;
      units.push(0xd800 + (code >> 10), 0xdc00 + (code & 0x3ff));
    } else {
      units.push(code);
    }
    i += length;
  }
  return fromCodeUnits(units);
}

// In chunks: String.fromCharCode with a whole file's worth of arguments overflows the stack.
function fromCodeUnits(units: number[]): string {
  let text = "";
  for (let i = 0; i < units.length; i += 8192) {
    text += String.fromCharCode(...units.slice(i, i + 8192));
  }
  return text;
}

export function isCalendarText(text: string): boolean {
  return /BEGIN:VCALENDAR/i.test(text) && /BEGIN:VEVENT/i.test(text);
}

// The courses in a calendar, from today on: the dates of the coming semester, each with a start
// and an end time. All-day entries (holidays, the lecture-free period) aren't courses.
export function lessonsFromCalendar(text: string, now: Date): Lesson[] {
  const from = startOfDay(now);
  const to = new Date(from.getTime() + LOOK_AHEAD_DAYS * DAY_MS);
  return parseCalendar(text, { from, to }, MAX_LESSONS)
    .filter((event) => !event.allDay)
    .map((event) => ({
      id: event.uid,
      title: event.title,
      location: event.location,
      start: event.startsAt.getTime(),
      end: event.endsAt.getTime(),
      link: event.url,
    }));
}

// A newly picked file replaces the old timetable on the days it covers and keeps the rest, so
// importing just this month doesn't wipe next month. A calendar link always has everything, so
// it simply replaces the old timetable.
export function mergeLessons(old: readonly Lesson[], fresh: readonly Lesson[]): Lesson[] {
  if (fresh.length === 0) {
    return [...old];
  }
  const first = startOfDay(new Date(Math.min(...fresh.map((l) => l.start)))).getTime();
  const last = startOfDay(new Date(Math.max(...fresh.map((l) => l.start)))).getTime() + DAY_MS;
  const kept = old.filter((lesson) => lesson.start < first || lesson.start >= last);
  return sortLessons([...kept, ...fresh]);
}

function sortLessons(lessons: Lesson[]): Lesson[] {
  return lessons.sort((a, b) => a.start - b.start || a.end - b.end || a.title.localeCompare(b.title));
}

// What someone pasted as their calendar link: TUNE's address, also as webcal:// (which calendar
// apps use for the same https address), with stray spaces from copying. Null if it isn't a link.
// Only https: the link carries a personal key, which must not travel unencrypted. Read with a
// pattern rather than `URL`, whose React Native version is much looser than the one in tests.
export function calendarLink(input: string): string | null {
  const link = input.trim().replace(/\s+/g, "").replace(/^webcals?:\/\//i, "https://");
  const host = hostOf(link);
  return host !== null && host.includes(".") ? link : null;
}

// "e-learning.tuhh.de" from "https://e-learning.tuhh.de/dispatch.php", null for anything that
// isn't an https link.
export function hostOf(link: string): string | null {
  const match = /^https:\/\/([a-z0-9.-]+)(?::\d+)?(?:[/?#]|$)/i.exec(link);
  return match === null ? null : match[1].toLowerCase();
}

export function needsRefresh(updatedAt: number, now: Date): boolean {
  return now.getTime() - updatedAt >= REFRESH_AFTER_MS;
}

// ---------------------------------------------------------------------------
// Which days and courses to show
// ---------------------------------------------------------------------------

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// "2026-12-08" for the phone's local day.
export function dayKey(ms: number): string {
  const date = new Date(ms);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// How many days from today `key` is (0 = today), counted in calendar days, so summer time
// changes don't make a day 23 or 25 hours long.
export function daysAhead(key: string, now: Date): number {
  const [year, month, day] = key.split("-").map(Number);
  const then = Date.UTC(year, month - 1, day);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((then - today) / DAY_MS);
}

// The days with courses from today on (up to two weeks ahead), for the chips.
export function timetableDays(lessons: readonly Lesson[], now: Date): string[] {
  const today = startOfDay(now).getTime();
  const until = today + CHIP_DAYS_AHEAD * DAY_MS;
  const days = new Set<string>();
  for (const lesson of lessons) {
    if (lesson.start >= today && lesson.start < until) {
      days.add(dayKey(lesson.start));
    }
  }
  return [...days].sort().slice(0, MAX_CHIPS);
}

export function lessonsOn(lessons: readonly Lesson[], day: string): Lesson[] {
  return sortLessons(lessons.filter((lesson) => dayKey(lesson.start) === day));
}

// The day the planner opens on: today while a course is still to come or running, otherwise
// the next day with courses. `days` must come from timetableDays.
export function defaultDay(lessons: readonly Lesson[], days: readonly string[], now: Date): string | null {
  if (days.length === 0) {
    return null;
  }
  const today = dayKey(now.getTime());
  if (days[0] === today) {
    const stillToCome = lessonsOn(lessons, today).some((lesson) => lesson.end > now.getTime());
    if (stillToCome || days.length === 1) {
      return today;
    }
    return days[1];
  }
  return days[0];
}

export function isRunning(lesson: Lesson, now: Date): boolean {
  return lesson.start <= now.getTime() && now.getTime() < lesson.end;
}

// ---------------------------------------------------------------------------
// What kind of course, and where a tap goes
// ---------------------------------------------------------------------------

export type LessonKind = "lecture" | "exercise" | "groupExercise" | "seminar" | "lab" | "exam";

// From the words in the title. Most specific first: "Gruppenübung" also contains "übung".
// `\b` doesn't work next to umlauts, so short words get their own edges.
const EDGE = "(?:^|[^a-zäöüß])";
const END = "(?:$|[^a-zäöüß])";
const KINDS: readonly (readonly [LessonKind, RegExp])[] = [
  ["groupExercise", new RegExp(`gruppen(?:ü|ue|u)bung|${EDGE}gü${END}|tutorium|tutorial|small group`, "i")],
  ["exam", /klausur|prüfung|pruefung|\bexam\b|examination/i],
  ["lab", /praktikum|labor|\blab\b|laboratory/i],
  ["seminar", /seminar/i],
  ["exercise", new RegExp(`(?:ü|ue)bung|${EDGE}hü${END}|exercise|problem class`, "i")],
  ["lecture", new RegExp(`vorlesung|${EDGE}vl${END}|lecture`, "i")],
];

export function lessonKind(title: string): LessonKind | null {
  return KINDS.find(([, pattern]) => pattern.test(title))?.[0] ?? null;
}

// Where a tap on a course goes: the page the calendar names for it when that's on Stud.IP,
// otherwise your courses in Stud.IP ("My courses"), where its page and files are one tap away.
export function studIpLink(lesson: Lesson): string {
  if (lesson.link !== null && hostOf(lesson.link) === hostOf(STUD_IP_MY_COURSES_URL)) {
    return lesson.link;
  }
  return STUD_IP_MY_COURSES_URL;
}
