// The campus number (#100) and the switch that leaves you out of it.
// supabase/migrations/…_campus_count.sql does the counting and the rounding.
import { supabase } from "@/lib/supabase";

import { parseCampusCount, type CampusCount } from "./campus-count";

const LOAD_ERROR = "Couldn't load the campus number. Pull down to try again.";

export async function fetchCampusCount(): Promise<CampusCount> {
  const { data, error } = await supabase.rpc("campus_count");
  const count = error ? null : parseCampusCount(data);
  if (count === null) {
    throw new Error(LOAD_ERROR);
  }
  return count;
}

// Settings → Privacy → "Show me in Everyone" (#122; "Count me on campus" before): on unless turned
// off. The column keeps its first name, counted_on_campus.
export async function fetchCountedOnCampus(userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from("profiles")
    .select("counted_on_campus")
    .eq("id", userId)
    .single<{ counted_on_campus: boolean }>();
  if (error || data === null) {
    throw new Error("Couldn't load this setting. Check your connection and try again.");
  }
  return data.counted_on_campus;
}

export async function setCountedOnCampus(userId: string, counted: boolean): Promise<void> {
  const { data, error } = await supabase
    .from("profiles")
    .update({ counted_on_campus: counted })
    .eq("id", userId)
    .select("id")
    .overrideTypes<{ id: string }[], { merge: false }>();
  // No row back means nothing was saved (e.g. the login ran out), so don't pretend it was.
  if (error || data === null || data.length !== 1) {
    throw new Error("Couldn't save. Check your connection and try again.");
  }
}
