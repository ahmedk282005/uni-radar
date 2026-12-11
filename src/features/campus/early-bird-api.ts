// Early bird (#284): who has been at uni the longest today, until noon. The database only tells
// the early bird and their groups and friends (…_campus_mood_mensa_call_early_bird.sql).
import { supabase } from "@/lib/supabase";

// The early bird's id if you may know it, otherwise null. Never throws: no crown is no loss.
export async function fetchEarlyBird(): Promise<string | null> {
  const { data, error } = await supabase.rpc("early_bird_today");
  if (error || !Array.isArray(data) || data.length === 0) {
    return null;
  }
  const id: unknown = (data[0] as { user_id?: unknown }).user_id;
  return typeof id === "string" ? id : null;
}
