// Where campus events come from (#217), and how the importer turns a calendar's events into rows
// for save_events. Plain code without imports (only a type), so Jest checks it too.
import type { CalendarEvent } from "./ics.ts";

// One public calendar (.ics) anyone can subscribe to.
export type Calendar = {
  // Who runs it, for logs and docs/OPERATIONS.md.
  name: string;
  url: string;
  // A collection of other calendars' events: an event here that a group's own calendar has too
  // (same start, same or longer title) is dropped, so the list shows it once.
  collects?: boolean;
};

export type EventSource = {
  // events.source: one of the values its check allows.
  id: "asta" | "tuhh" | "newsletter" | "editor";
  // Read together and saved as one list. None: the source is skipped.
  calendars: Calendar[];
  // Titles to leave out, such as committee meetings.
  leaveOut?: RegExp;
};

function google(id: string): string {
  return `https://calendar.google.com/calendar/ical/${id}/public/basic.ics`;
}

export const EVENT_SOURCES: EventSource[] = [
  // Every calendar on the AStA's events page (https://www.asta.tuhh.de/events/, the
  // "Abonnier-Link" of each): the AStA's own, its "all events" collection, and those of the
  // student councils (FSR) and the Kino-AG. Their weekly meetings ("Sitzung") are left out:
  // the list is for things to go to with friends (owner's choice, 9 Dec). FSR GTW's calendar is
  // listed there too but Google answers "not found" (Dec 2026), so it isn't read.
  {
    id: "asta",
    leaveOut: /sitzung/i,
    calendars: [
      {
        name: "Alle Veranstaltungen",
        url: google("b249822ae5242dd6e903a6c214307cd4e5fbe8e86323a015f3c61693ef303344%40group.calendar.google.com"),
        collects: true,
      },
      { name: "AStA", url: "https://cloud.asta.tuhh.de/remote.php/dav/public-calendars/JBFfRm4aEQnFkbne/?export" },
      { name: "FSR AIW", url: google("fsr.aiw.ges%40gmail.com") },
      { name: "FSR BAU", url: google("eca3a8c544dc2194b005f025bdf3745d3de4803a0175f8bf7b37dfac34fbf32c%40group.calendar.google.com") },
      { name: "FSR ET/IT", url: google("webmaster%40fsr-etit.de") },
      {
        name: "FSR Lernveranstaltungen",
        url: google("4c8efcdf705bae01550d0f4ff03d961119afc7dc362f86c24249ec546da635ad%40group.calendar.google.com"),
      },
      { name: "Kino-AG", url: google("kino-ag%40tuhh.de") },
      { name: "Fachschaft Schiffbau", url: google("r3cgiq6koj7t1m9hijgkqcn6co%40group.calendar.google.com") },
      { name: "FSR MB", url: google("00e597dd2e012b23c0da825739442f9fe54abad46ce9d74c832c30f3f4040223%40group.calendar.google.com") },
      { name: "FSR MWT", url: google("mwt.veranstaltungen%40gmail.com") },
      { name: "FSR VT", url: google("d9089d2bea8f76b9ac3da45cc6db4f5418d1dc781ae102cc8390b50165c340cf%40group.calendar.google.com") },
    ],
  },
  // TUHH's own public event calendar (https://intranet.tuhh.de/events/, no login): talks,
  // Career Center workshops, exhibitions, concerts (#249).
  { id: "tuhh", calendars: [{ name: "TUHH", url: "https://intranet.tuhh.de/events/tuhh.ics" }] },
];

// How far ahead the list looks, and how long an event stays after it ended.
export const IMPORT_DAYS_AHEAD = 28;
export const IMPORT_DAYS_BEHIND = 1;

// More would be a broken calendar or not a campus calendar at all.
export const MAX_EVENTS_PER_SOURCE = 300;
export const MAX_CALENDAR_BYTES = 2_000_000;

export function importWindow(now: Date): { from: Date; to: Date } {
  const day = 24 * 60 * 60 * 1000;
  return {
    from: new Date(now.getTime() - IMPORT_DAYS_BEHIND * day),
    to: new Date(now.getTime() + IMPORT_DAYS_AHEAD * day),
  };
}

export type EventRow = {
  source_uid: string;
  title: string;
  description: string | null;
  location: string | null;
  url: string | null;
  starts_at: string;
  ends_at: string;
  all_day: boolean;
};

export function eventRows(events: CalendarEvent[]): EventRow[] {
  // A calendar can list the same date twice (a changed date next to the rule's own): keep one.
  const seen = new Set<string>();
  const rows: EventRow[] = [];
  for (const event of events) {
    if (seen.has(event.uid)) {
      continue;
    }
    seen.add(event.uid);
    rows.push({
      source_uid: event.uid,
      title: event.title,
      description: event.description,
      location: event.location,
      url: event.url,
      starts_at: event.startsAt.toISOString(),
      ends_at: event.endsAt.toISOString(),
      all_day: event.allDay,
    });
  }
  return rows;
}

// Letters and digits only, so "Barsu(pilami)" and "barsupilami" count as the same title.
function titleKey(title: string): string {
  return title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
}

// The same event twice: same start, and one title is the other or starts with it ("nerdBar" and
// "nerdBar + Karaoke"), at least four letters long so short words don't match by chance.
function sameEvent(a: CalendarEvent, b: CalendarEvent): boolean {
  if (a.startsAt.getTime() !== b.startsAt.getTime()) {
    return false;
  }
  const [x, y] = [titleKey(a.title), titleKey(b.title)].sort((p, q) => p.length - q.length);
  return x.length >= 4 && y.startsWith(x);
}

// One list from the events of a source's calendars: titles in `leaveOut` go, and an event a
// collecting calendar shares with a group's own calendar stays once, with the longer title
// (it usually says more, like "nerdBar mit Karaoke"). Sorted by start, at most `max`.
export function mergeCalendars(
  lists: { calendar: Calendar; events: CalendarEvent[] }[],
  leaveOut?: RegExp,
  max = MAX_EVENTS_PER_SOURCE,
): CalendarEvent[] {
  const keep = (event: CalendarEvent) => !leaveOut || !leaveOut.test(event.title);
  const own = lists.filter((l) => !l.calendar.collects).flatMap((l) => l.events.filter(keep));
  const merged = [...own];
  for (const list of lists.filter((l) => l.calendar.collects)) {
    for (const event of list.events.filter(keep)) {
      const twin = merged.findIndex((other) => sameEvent(other, event));
      if (twin === -1) {
        merged.push(event);
      } else if (event.title.length > merged[twin].title.length) {
        merged[twin] = event;
      }
    }
  }
  return merged
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime() || a.uid.localeCompare(b.uid))
    .slice(0, max);
}
