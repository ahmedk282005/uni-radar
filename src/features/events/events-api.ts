// Campus events (#217): reading the list, who's going, and saying "I'm going".
// supabase/migrations/…_campus_events.sql has the tables and what each person may see.
import { strings } from "@/lib/i18n/strings";
import { supabase } from "@/lib/supabase";

import { importReadSomething, parseEvents, parseGoingCounts, type CampusEvent, type GoingRow } from "./events";
import { eventStrings } from "./strings";

// The import shouldn't hold up the list: after this long the app shows what it has.
const IMPORT_TIMEOUT_MS = 8000;

// Asks the server to read the AStA's and TUHH's calendars again. The server does it at most once
// an hour (whoever opens the events first), so this is cheap to call every time. True when it
// read a calendar, i.e. the list may have changed. Never throws: offline just means no new events.
export async function importEvents(): Promise<boolean> {
  try {
    const { data, error } = await supabase.functions.invoke("import-events", {
      method: "POST",
      timeout: IMPORT_TIMEOUT_MS,
    });
    return error === null && importReadSomething(data);
  } catch {
    return false;
  }
}

// Events that aren't over yet, soonest first; with `startingBefore` only those that start before
// then (the radar only needs today's).
export async function fetchEvents(now: Date, startingBefore?: Date): Promise<CampusEvent[]> {
  let query = supabase
    .from("events")
    .select("id, source, title, description, location, url, starts_at, ends_at, all_day")
    .gt("ends_at", now.toISOString());
  if (startingBefore !== undefined) {
    query = query.lt("starts_at", startingBefore.toISOString());
  }
  const { data, error } = await query.order("starts_at").limit(200);
  if (error) {
    throw new Error(strings(eventStrings).loadError);
  }
  return parseEvents(data);
}

type GoingQueryRow = { event_id: string; user_id: string; profiles: { display_name: string } | null };

// Who's going, by name: the database only shows you and your groups and friends.
export async function fetchGoing(): Promise<GoingRow[]> {
  const { data, error } = await supabase
    .from("event_going")
    .select("event_id, user_id, profiles(display_name)")
    .overrideTypes<GoingQueryRow[], { merge: false }>();
  if (error || data === null) {
    throw new Error(strings(eventStrings).loadError);
  }
  return data.flatMap((row) =>
    row.profiles === null ? [] : [{ eventId: row.event_id, userId: row.user_id, name: row.profiles.display_name }],
  );
}

// How many are going to each event (you, your people and everyone in Everyone), never who.
export async function fetchGoingCounts(): Promise<Map<string, number>> {
  const { data, error } = await supabase.rpc("event_going_counts");
  if (error) {
    throw new Error(strings(eventStrings).loadError);
  }
  return parseGoingCounts(data);
}

export async function setGoing(eventId: string, going: boolean): Promise<void> {
  const { error } = await supabase.rpc("set_event_going", { event: eventId, going });
  if (error) {
    // P0002: the event is over or was taken out of the calendar since the list loaded.
    throw new Error(error.code === "P0002" ? strings(eventStrings).eventOver : strings(eventStrings).saveError);
  }
}
