import { strings } from "@/lib/i18n/strings";
import { supabase } from "@/lib/supabase";

import { isPingResult, type PingKind, type PingResult } from "./ping-kinds";
import { pingStrings } from "./strings";

// Sends a quick ping (#26). The server decides whether it may go out (friends at uni only,
// limits) and answers with what happened.
export async function sendPing(friendId: string, kind: PingKind): Promise<{ result: PingResult; sent: number }> {
  const { data, error } = await supabase.functions.invoke<{ result?: unknown; sent?: unknown }>("ping", {
    method: "POST",
    body: { to: friendId, kind },
  });
  if (error || data === null || !isPingResult(data.result) || typeof data.sent !== "number") {
    throw new Error(strings(pingStrings).sendError);
  }
  return { result: data.result, sent: data.sent };
}
