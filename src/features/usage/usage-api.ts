// Usage numbers (#175): the app only says "opened today". Counting happens in the database
// (supabase/migrations/…_usage_numbers.sql), which keeps one date per person and daily totals.
import { supabase } from "@/lib/supabase";

export async function noteAppOpen(): Promise<void> {
  const { error } = await supabase.rpc("note_app_open");
  if (error) {
    throw new Error(error.message);
  }
}
