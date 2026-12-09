import { supabase } from "@/lib/supabase";

import type { StatusWriteResult } from "@/features/presence/my-status";
import { notifyOwnPresenceSaved } from "@/features/presence/own-presence-events";
import { strings } from "@/lib/i18n/strings";
import { buildingStrings } from "./strings";

// Sets (or with null, removes) the building friends see. Only touches a row that is "at uni":
// the database refuses a building on any other status anyway, and a hidden row (ghost mode)
// is never changed. "unchanged" = the row isn't "at uni" (left, switched by hand, or hidden).
export async function setMyBuilding(userId: string, building: string | null): Promise<StatusWriteResult> {
  const { data, error } = await supabase
    .from("presence")
    .update({ building })
    .eq("user_id", userId)
    .eq("status", "at_uni")
    .select("user_id")
    .overrideTypes<{ user_id: string }[], { merge: false }>();
  if (error || data === null) {
    throw new Error(strings(buildingStrings).saveError);
  }
  if (data.length !== 1) {
    return "unchanged";
  }
  // So the radar shows the building at once (see own-presence-events.ts).
  notifyOwnPresenceSaved();
  return "ok";
}
