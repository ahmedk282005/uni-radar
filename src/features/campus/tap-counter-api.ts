// The "I'm here" tap counter: one number for the whole app, kept by
// supabase/migrations/…_im_here_tap_counter.sql (no user ids, nothing about who tapped).
import { supabase } from "@/lib/supabase";

import { parseTapTotal } from "./tap-counter";

// The total so far, or null if it couldn't be read (the counter is just for fun: no error shown).
export async function fetchTapTotal(): Promise<number | null> {
  const { data, error } = await supabase.rpc("im_here_tap_total");
  return error ? null : parseTapTotal(data);
}

// Adds your taps; answers the new total, or null when the server said no (not at uni any more,
// or a network problem). The floats themselves go out separately, through Realtime.
export async function addTaps(taps: number): Promise<number | null> {
  const { data, error } = await supabase.rpc("add_im_here_taps", { taps });
  return error ? null : parseTapTotal(data);
}
