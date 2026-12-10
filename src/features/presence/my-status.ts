import { notifyArrival } from "@/features/notifications/arrival-alerts-api";
import { strings } from "@/lib/i18n/strings";
import { supabase } from "@/lib/supabase";

import { notifyOwnPresenceSaved } from "./own-presence-events";
import { presenceStrings } from "./strings";
import type { SharedStatus } from "./types";

// "unchanged": the request reached the server but no row matched (ghost mode is on, or for a
// refresh the status isn't "at uni" any more). Network and server errors throw.
export type StatusWriteResult = "ok" | "unchanged";

// Ghost mode wins (CLAUDE.md privacy rule 4): none of these functions ever touches a hidden
// row, so neither the switch nor automatic detection can un-hide anyone.
async function updateOwnPresence(
  userId: string,
  changes: { status: SharedStatus; building?: null },
  onlyIfStatus: SharedStatus | null,
): Promise<StatusWriteResult> {
  let query = supabase.from("presence").update(changes).eq("user_id", userId).neq("status", "hidden");
  if (onlyIfStatus !== null) {
    query = query.eq("status", onlyIfStatus);
  }
  const { data, error } = await query
    // Return the changed rows. A forbidden update doesn't raise an error under RLS — it just
    // changes nothing — so counting rows is the only way to notice.
    .select("user_id")
    .overrideTypes<{ user_id: string }[], { merge: false }>();

  if (error || data === null) {
    throw new Error(strings(presenceStrings).saveStatusError);
  }
  if (data.length !== 1) {
    return "unchanged";
  }
  notifyOwnPresenceSaved();
  return "ok";
}

// The manual "I'm at uni" switch. Throws when nothing changed, so the switch can say why.
export async function setMyStatus(userId: string, status: SharedStatus): Promise<void> {
  // No building: the manual switch has no location.
  if ((await updateOwnPresence(userId, { status, building: null }, null)) !== "ok") {
    throw new Error(strings(presenceStrings).statusNotChanged);
  }
  if (status === "at_uni") {
    // Friends who asked hear about it (#25), if this was an arrival. Not awaited: the switch
    // shouldn't wait for it.
    notifyArrival(ARRIVAL_NOTIFY_TIMEOUT_MS);
  }
}

// How long announcing an arrival may take before giving up.
export const ARRIVAL_NOTIFY_TIMEOUT_MS = 4000;

export const MAX_NOTE_LENGTH = 40;

// Writes (or with null, removes) the user's note. Only works while at uni: the server deletes
// notes outside "at uni", so this only touches an at-uni row and says when nothing changed.
export async function setMyNote(userId: string, note: string | null): Promise<void> {
  const trimmed = note === null ? "" : note.trim();
  const { data, error } = await supabase
    .from("presence")
    .update({ note: trimmed === "" ? null : trimmed.slice(0, MAX_NOTE_LENGTH) })
    .eq("user_id", userId)
    .eq("status", "at_uni")
    .select("user_id")
    .overrideTypes<{ user_id: string }[], { merge: false }>();
  if (error || data === null) {
    throw new Error(strings(presenceStrings).saveNoteError);
  }
  if (data.length !== 1) {
    throw new Error(strings(presenceStrings).notesOnlyAtUni);
  }
}

// "I'm free" for these many minutes (#221). The database accepts exactly these.
export const FREE_MINUTES = [30, 60, 120] as const;
export type FreeMinutes = (typeof FREE_MINUTES)[number];

// Tells friends you're free from now for `minutes`, or with null that you're not free any more.
// Only works while at uni: the server says when nothing changed, and the error says why.
export async function setMyFree(minutes: FreeMinutes | null): Promise<void> {
  const { data, error } = await supabase.rpc("set_free", { minutes: minutes ?? 0 });
  if (error || typeof data !== "boolean") {
    throw new Error(strings(presenceStrings).saveFreeError);
  }
  if (!data) {
    throw new Error(strings(presenceStrings).freeOnlyAtUni);
  }
}

// Automatic detection: an arrival or departure.
export function saveCampusStatus(userId: string, status: SharedStatus): Promise<StatusWriteResult> {
  return updateOwnPresence(userId, { status, building: null }, null);
}

// Automatic detection, still on campus: the database trigger moves updated_at (the 12 h rule)
// but not status_since, because the status doesn't change. Leaves any other status alone, so
// it can't override the manual switch.
export function refreshAtUni(userId: string): Promise<StatusWriteResult> {
  return updateOwnPresence(userId, { status: "at_uni" }, "at_uni");
}
