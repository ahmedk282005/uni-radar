import { supabase } from "@/lib/supabase";

import { parseUsualDays, type Weekday } from "./usual-days";

const LOAD_ERROR = "Couldn't load your usual days. Check your connection and try again.";
const SAVE_ERROR = "Couldn't save your usual days. Check your connection and try again.";

export async function fetchMyUsualDays(userId: string): Promise<Weekday[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("usual_days")
    .eq("id", userId)
    .single<{ usual_days: unknown }>();
  if (error || data === null) {
    throw new Error(LOAD_ERROR);
  }
  return parseUsualDays(data.usual_days);
}

// Replaces your usual days; the database sorts them and answers with what it stored.
export async function saveMyUsualDays(days: Weekday[]): Promise<Weekday[]> {
  const { data, error } = await supabase.rpc("set_usual_days", { days });
  if (error) {
    throw new Error(SAVE_ERROR);
  }
  return parseUsualDays(data);
}
