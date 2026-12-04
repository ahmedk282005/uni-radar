import { supabase } from "@/lib/supabase";

import { MAX_FEEDBACK_LENGTH } from "./feedback";

// Feedback is write-only: the app can send it but never read any back (the maintainer reads it
// in the Supabase dashboard). The server attaches the sender unless `anonymous` is set.
export async function sendFeedback(message: string, anonymous: boolean): Promise<void> {
  const { error } = await supabase.rpc("send_feedback", {
    message: message.trim().slice(0, MAX_FEEDBACK_LENGTH),
    anonymous,
  });
  if (error) {
    throw new Error("Couldn't send your feedback. Check your connection and try again.");
  }
}
