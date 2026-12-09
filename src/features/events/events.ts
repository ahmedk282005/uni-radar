// Campus events (#217): the pure logic behind the Events list, the event sheet and the radar line.
// No Supabase and no React here, so it's all unit-tested (events.test.ts).
import { parseTimestamp } from "@/features/presence/member-from-row";
import { formatTime, isSameDay } from "@/lib/time";

import type { eventStrings } from "./strings";

export type CampusEvent = {
  id: string;
  // Which calendar it came from: "asta" (the AStA's calendars), "tuhh" (TUHH's, #249), later
  // "newsletter" or "editor" (#218).
  source: string;
  title: string;
  description: string | null;
  location: string | null;
  url: string | null;
  startsAt: Date;
  endsAt: Date;
  allDay: boolean;
};

// One "I'm going" the app may see: yours, or one of your groups' and friends' (the database
// only shows those, with their names).
export type GoingRow = { eventId: string; userId: string; name: string };

// Who's going to one event, as far as you may know: you, your people by name, and how many in
// total (strangers only ever as part of that number, privacy rule 6).
export type Going = { me: boolean; names: string[]; total: number };

export const NOBODY_GOING: Going = { me: false, names: [], total: 0 };

type EventTexts = (typeof eventStrings)["en"];

// --- Reading the database's answers -----------------------------------------------------------

type EventRow = {
  id: string;
  source: string;
  title: string;
  description: string | null;
  location: string | null;
  url: string | null;
  starts_at: string;
  ends_at: string;
  all_day: boolean;
};

function isEventRow(value: unknown): value is EventRow {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const row = value as Record<string, unknown>;
  const textOrNull = (key: string) => row[key] === null || typeof row[key] === "string";
  return (
    typeof row.id === "string" &&
    typeof row.source === "string" &&
    typeof row.title === "string" &&
    typeof row.starts_at === "string" &&
    typeof row.ends_at === "string" &&
    typeof row.all_day === "boolean" &&
    textOrNull("description") &&
    textOrNull("location") &&
    textOrNull("url")
  );
}

// Rows that don't look right are left out rather than breaking the whole list.
export function parseEvents(data: unknown): CampusEvent[] {
  if (!Array.isArray(data)) {
    return [];
  }
  const events: CampusEvent[] = [];
  for (const row of data) {
    if (!isEventRow(row)) {
      continue;
    }
    const startsAt = parseTimestamp(row.starts_at);
    const endsAt = parseTimestamp(row.ends_at);
    if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
      continue;
    }
    events.push({
      id: row.id,
      source: row.source,
      title: row.title,
      description: row.description,
      location: row.location,
      // The database only takes http(s) links; checked again because the app opens it.
      url: row.url !== null && /^https?:\/\//i.test(row.url) ? row.url : null,
      startsAt,
      endsAt,
      allDay: row.all_day,
    });
  }
  return events.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
}

// event_going_counts() → event id → how many are going (you, your people and everyone who's
// in Everyone).
export function parseGoingCounts(data: unknown): Map<string, number> {
  const counts = new Map<string, number>();
  if (!Array.isArray(data)) {
    return counts;
  }
  for (const row of data) {
    if (typeof row === "object" && row !== null) {
      const { event_id: eventId, going } = row as Record<string, unknown>;
      if (typeof eventId === "string" && typeof going === "number") {
        counts.set(eventId, going);
      }
    }
  }
  return counts;
}

// Puts the names and the numbers together. The total is never smaller than the names the app
// can see (the count can lag a moment behind, or you may have turned Everyone off).
export function buildGoing(rows: GoingRow[], counts: Map<string, number>, myId: string): Map<string, Going> {
  const byEvent = new Map<string, Going>();
  for (const row of rows) {
    const going = byEvent.get(row.eventId) ?? { me: false, names: [], total: 0 };
    if (row.userId === myId) {
      going.me = true;
    } else if (!going.names.includes(row.name)) {
      going.names.push(row.name);
    }
    byEvent.set(row.eventId, going);
  }
  for (const going of byEvent.values()) {
    going.names.sort((a, b) => a.localeCompare(b));
  }
  const eventIds = new Set([...byEvent.keys(), ...counts.keys()]);
  for (const eventId of eventIds) {
    const going = byEvent.get(eventId) ?? { me: false, names: [], total: 0 };
    const known = going.names.length + (going.me ? 1 : 0);
    going.total = Math.max(counts.get(eventId) ?? 0, known);
    byEvent.set(eventId, going);
  }
  return byEvent;
}

// What the "I'm going" button changes, before the server has answered (so the tap feels instant).
export function withMyAnswer(going: Going, imGoing: boolean): Going {
  if (going.me === imGoing) {
    return going;
  }
  return { ...going, me: imGoing, total: Math.max(0, going.total + (imGoing ? 1 : -1)) };
}

// --- Days and times -----------------------------------------------------------------------------

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// The last moment of an event. All-day events end at midnight of the next day (that's how
// calendars write them), which belongs to the day before.
function lastMoment(event: CampusEvent): Date {
  return new Date(Math.max(event.startsAt.getTime(), event.endsAt.getTime() - 1));
}

export function isOver(event: CampusEvent, now: Date): boolean {
  return event.endsAt.getTime() <= now.getTime();
}

export function isHappeningNow(event: CampusEvent, now: Date): boolean {
  return event.startsAt.getTime() <= now.getTime() && !isOver(event, now);
}

// Is the event on today (started today, or already running and not over)?
export function isOnToday(event: CampusEvent, now: Date): boolean {
  return !isOver(event, now) && (isSameDay(event.startsAt, now) || event.startsAt.getTime() < now.getTime());
}

export type EventDay = { key: string; day: Date; events: CampusEvent[] };

// Upcoming events by day, in the phone's time. Something that already started (a festival week,
// a party that's on) sits under today, so it isn't hidden in the past.
export function groupByDay(events: CampusEvent[], now: Date): EventDay[] {
  const today = startOfDay(now);
  const days = new Map<string, EventDay>();
  const sorted = [...events]
    .filter((event) => !isOver(event, now))
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  for (const event of sorted) {
    const start = startOfDay(event.startsAt);
    const day = start.getTime() < today.getTime() ? today : start;
    const key = `${day.getFullYear()}-${day.getMonth() + 1}-${day.getDate()}`;
    const entry = days.get(key) ?? { key, day, events: [] };
    entry.events.push(event);
    days.set(key, entry);
  }
  return [...days.values()];
}

function shortDate(date: Date, s: EventTexts): string {
  return s.dayAndDate(s.weekdayShort(date.getDay()), date.getDate(), s.month(date.getMonth()));
}

// "Today", "Tomorrow" or "Thursday 10 Dec".
export function dayLabel(day: Date, now: Date, s: EventTexts): string {
  if (isSameDay(day, now)) {
    return s.today;
  }
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  if (isSameDay(day, tomorrow)) {
    return s.tomorrow;
  }
  return s.dayAndDate(s.weekday(day.getDay()), day.getDate(), s.month(day.getMonth()));
}

// "18:00–20:00", "Now · until 20:00", "All day", "All day, until Fri 12 Dec", "22:00 until Sat 03:00".
export function timeText(event: CampusEvent, now: Date, s: EventTexts): string {
  const last = lastMoment(event);
  if (event.allDay) {
    return isSameDay(event.startsAt, last) ? s.allDay : s.allDayUntil(shortDate(last, s));
  }
  const end = formatTime(event.endsAt);
  const endWithDay = (from: Date) =>
    isSameDay(event.endsAt, from) ? end : `${s.weekdayShort(event.endsAt.getDay())} ${end}`;
  if (isHappeningNow(event, now)) {
    return s.nowUntil(endWithDay(now));
  }
  if (isSameDay(event.startsAt, last)) {
    return s.fromUntil(formatTime(event.startsAt), end);
  }
  return s.fromUntilDay(formatTime(event.startsAt), endWithDay(event.startsAt));
}

// --- Who's going --------------------------------------------------------------------------------

// Up to two names, or all three when that's everyone: "Lena, Jonas + 3" rather than a long list.
function shortList(names: string[], othersToo: boolean): string[] {
  return names.length === 3 && !othersToo ? names : names.slice(0, 2);
}

function joinNames(names: string[], s: EventTexts): string {
  if (names.length <= 1) {
    return names.join("");
  }
  return s.and(names.slice(0, -1).join(", "), names[names.length - 1]);
}

// The line under an event: "You're going", "Lena is going", "You and Lena are going",
// "Lena, Jonas + 3 going", "5 going", or nothing when nobody is.
export function goingText(going: Going, s: EventTexts): string | null {
  const people = going.me ? [s.you, ...going.names] : going.names;
  const strangers = Math.max(0, going.total - people.length);
  if (people.length === 0) {
    return strangers > 0 ? s.countGoing(strangers) : null;
  }
  const shown = shortList(people, strangers > 0);
  const more = people.length - shown.length + strangers;
  if (more > 0) {
    return s.plusMoreGoing(shown.join(", "), more);
  }
  if (people.length === 1) {
    return going.me ? s.youreGoing : s.oneIsGoing(people[0]);
  }
  return s.areGoing(joinNames(shown, s));
}

// The radar line (#217): the next event today that some of your people are going to. Only names
// (never a count of strangers): the radar is about your people.
export type FriendsGoingToday = { event: CampusEvent; text: string; label: string };

export function friendsGoingToday(
  events: CampusEvent[],
  going: Map<string, Going>,
  now: Date,
  s: EventTexts,
): FriendsGoingToday | null {
  const next = events
    .filter((event) => isOnToday(event, now) && (going.get(event.id)?.names.length ?? 0) > 0)
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())[0];
  if (next === undefined) {
    return null;
  }
  const names = going.get(next.id)?.names ?? [];
  const shown = shortList(names, false);
  const who =
    names.length === 1
      ? s.oneFriendGoing(names[0])
      : shown.length < names.length
        ? s.friendsGoing(`${shown.join(", ")} + ${names.length - shown.length}`)
        : s.friendsGoing(joinNames(shown, s));
  const time = timeText(next, now, s);
  return {
    event: next,
    text: s.friendsGoingToday(who, next.title),
    label: s.friendsGoingTodayLabel(who, next.title, time),
  };
}

// --- The calendar import --------------------------------------------------------------------------

// import-events answers { sources: { asta: 12 } } after reading a calendar, or "recent"/"error"
// when it didn't. Only a fresh read can have changed the list, so only then it's loaded again.
export function importReadSomething(data: unknown): boolean {
  if (typeof data !== "object" || data === null) {
    return false;
  }
  const sources = (data as { sources?: unknown }).sources;
  if (typeof sources !== "object" || sources === null) {
    return false;
  }
  return Object.values(sources).some((result) => typeof result === "number");
}

// --- Which calendars to show (#249) -------------------------------------------------------------

// The chips above the list: everything, only the AStA's (with its newsletter, #218) or only TUHH's.
export type EventFilter = "all" | "asta" | "tuhh";

export function matchesFilter(event: CampusEvent, filter: EventFilter): boolean {
  if (filter === "all") {
    return true;
  }
  if (filter === "tuhh") {
    return event.source === "tuhh";
  }
  return event.source === "asta" || event.source === "newsletter";
}
