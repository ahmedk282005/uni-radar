// Brings campus events into the database (#217).
//   POST /functions/v1/import-events   (no body)
// The app calls it when someone opens the events, before loading them. For each source in
// EVENT_SOURCES, claim_event_import lets it through at most once an hour, however many phones
// ask, so the AStA's server hears from us at most hourly; then the calendar is read and
// save_events stores the next four weeks (updating known events, deleting cancelled ones).
// No cron and no extra secret: a signed-in person's call is the trigger.
import { adminClient, callerId } from "../_shared/admin-client.ts";
import {
  EVENT_SOURCES,
  MAX_CALENDAR_BYTES,
  MAX_EVENTS_PER_SOURCE,
  eventRows,
  importWindow,
} from "../_shared/event-sources.ts";
import { preflight, reply } from "../_shared/http.ts";
import { parseCalendar } from "../_shared/ics.ts";

// A slow calendar must not keep the phone waiting: the app shows what's stored after a few
// seconds anyway.
const FETCH_TIMEOUT_MS = 8000;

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
    if (source.calendarUrl === "") {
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
      const response = await fetch(source.calendarUrl, {
        headers: { Accept: "text/calendar" },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const text = await response.text();
      if (text.length > MAX_CALENDAR_BYTES || !text.includes("BEGIN:VCALENDAR")) {
        throw new Error("not a calendar, or too big");
      }
      const window = importWindow(new Date());
      const rows = eventRows(parseCalendar(text, window, MAX_EVENTS_PER_SOURCE));
      const { data: saved, error: saveError } = await admin.rpc("save_events", {
        source: source.id,
        items: rows,
        window_start: window.from.toISOString(),
        window_end: window.to.toISOString(),
      });
      if (saveError) {
        throw new Error(saveError.message);
      }
      results[source.id] = typeof saved === "number" ? saved : rows.length;
    } catch (e) {
      const reason = e instanceof Error ? e.message : String(e);
      console.error(`import-events: ${source.id} failed:`, reason);
      await admin.rpc("fail_event_import", { source: source.id, reason });
      results[source.id] = "error";
    }
  }
  return reply(200, { sources: results });
});
