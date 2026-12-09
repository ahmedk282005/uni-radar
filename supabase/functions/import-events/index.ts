// Brings campus events into the database (#217, #249).
//   POST /functions/v1/import-events   (no body)
// The app calls it when someone opens the events, before loading them. For each source in
// EVENT_SOURCES (the AStA's calendars, TUHH's), claim_event_import lets it through at most once
// an hour, however many phones ask, so the calendars hear from us at most hourly; then its
// calendars are read and save_events stores the next four weeks (updating known events,
// deleting cancelled ones). No cron and no extra secret: a signed-in person's call is the trigger.
import { adminClient, callerId } from "../_shared/admin-client.ts";
import {
  type Calendar,
  EVENT_SOURCES,
  MAX_CALENDAR_BYTES,
  MAX_EVENTS_PER_SOURCE,
  eventRows,
  importWindow,
  mergeCalendars,
} from "../_shared/event-sources.ts";
import { preflight, reply } from "../_shared/http.ts";
import { type CalendarEvent, parseCalendar } from "../_shared/ics.ts";

// A slow calendar must not keep the phone waiting: the app shows what's stored after a few
// seconds anyway.
const FETCH_TIMEOUT_MS = 8000;

async function readCalendar(calendar: Calendar, window: { from: Date; to: Date }): Promise<CalendarEvent[]> {
  const response = await fetch(calendar.url, {
    headers: { Accept: "text/calendar" },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`${calendar.name}: HTTP ${response.status}`);
  }
  const text = await response.text();
  if (text.length > MAX_CALENDAR_BYTES || !text.includes("BEGIN:VCALENDAR")) {
    throw new Error(`${calendar.name}: not a calendar, or too big`);
  }
  return parseCalendar(text, window, MAX_EVENTS_PER_SOURCE);
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return preflight();
  }
  if (request.method !== "POST") {
    return reply(405, { error: "Use POST." });
  }
  const admin = adminClient();
  if ((await callerId(admin, request)) === null) {
    return reply(401, { error: "Not signed in." });
  }

  const results: Record<string, string | number> = {};
  for (const source of EVENT_SOURCES) {
    if (source.calendars.length === 0) {
      continue;
    }
    const { data: claimed, error: claimError } = await admin.rpc("claim_event_import", { source: source.id });
    if (claimError) {
      console.error(`import-events: claim for ${source.id} failed:`, claimError.message);
      results[source.id] = "error";
      continue;
    }
    if (claimed !== true) {
      results[source.id] = "recent";
      continue;
    }
    try {
      const window = importWindow(new Date());
      const read = await Promise.allSettled(source.calendars.map((calendar) => readCalendar(calendar, window)));
      const lists: { calendar: Calendar; events: CalendarEvent[] }[] = [];
      const failed: string[] = [];
      read.forEach((outcome, i) => {
        if (outcome.status === "fulfilled") {
          lists.push({ calendar: source.calendars[i], events: outcome.value });
        } else {
          failed.push(outcome.reason instanceof Error ? outcome.reason.message : String(outcome.reason));
        }
      });
      if (lists.length === 0) {
        throw new Error(failed.join("; "));
      }
      const rows = eventRows(mergeCalendars(lists, source.leaveOut));
      // One calendar not answering must not delete its events (and who's going to them): then
      // only add and update, and delete next hour when all of them answer again.
      const deleteFrom = failed.length === 0 ? window.from : window.to;
      const { data: saved, error: saveError } = await admin.rpc("save_events", {
        source: source.id,
        items: rows,
        window_start: deleteFrom.toISOString(),
        window_end: window.to.toISOString(),
      });
      if (saveError) {
        throw new Error(saveError.message);
      }
      results[source.id] = typeof saved === "number" && failed.length === 0 ? saved : rows.length;
      if (failed.length > 0) {
        console.error(`import-events: ${source.id} partly failed:`, failed.join("; "));
        await admin.rpc("fail_event_import", { source: source.id, reason: failed.join("; ") });
      }
    } catch (e) {
      const reason = e instanceof Error ? e.message : String(e);
      console.error(`import-events: ${source.id} failed:`, reason);
      await admin.rpc("fail_event_import", { source: source.id, reason });
      results[source.id] = "error";
    }
  }
  return reply(200, { sources: results });
});
