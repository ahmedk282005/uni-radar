// Where campus events come from (#217), and how the importer turns a calendar's events into rows
// for save_events. Plain code without imports (only a type), so Jest checks it too.
import type { CalendarEvent } from "./ics.ts";

export type EventSource = {
  // events.source: one of the values its check allows.
  id: "asta" | "newsletter" | "editor";
  // A public calendar (.ics) anyone can subscribe to. Empty: not known yet, so it's skipped.
  calendarUrl: string;
};

export const EVENT_SOURCES: EventSource[] = [
  // The AStA's public "All events" calendar: events for and by students
  // (https://www.asta.tuhh.de/en/events, "subscribe"). Waiting for its link (#217).
  { id: "asta", calendarUrl: "" },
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
