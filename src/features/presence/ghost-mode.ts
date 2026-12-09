import "@/lib/install-local-storage";

import { settingsStrings } from "@/features/settings/strings";
import { strings } from "@/lib/i18n/strings";
import { supabase } from "@/lib/supabase";

import { presenceStrings } from "./strings";
import type { SharedStatus } from "./types";

// Ghost mode lives in two places:
//   - on the server, presence.status = 'hidden': friends see "Hidden", and every status write
//     the app makes skips a hidden row (my-status.ts), so nothing can un-hide by accident;
//   - on this phone, a flag: background tasks check it and send nothing at all while it's on
//     (CLAUDE.md privacy rule 4), not even writes the server would ignore.
const GHOST_KEY = "uni-radar.ghost-mode";


export function isGhostModeOnHere(): boolean {
  return localStorage.getItem(GHOST_KEY) === "on";
}

// Keeps the flag in line with the server, e.g. after ghost mode was changed on another phone.
export function rememberGhostMode(isOn: boolean): void {
  if (isOn) {
    localStorage.setItem(GHOST_KEY, "on");
  } else {
    localStorage.removeItem(GHOST_KEY);
  }
}

export async function turnOnGhostMode(userId: string): Promise<void> {
  // The flag first: a background task that runs while the request is on its way already
  // sends nothing.
  rememberGhostMode(true);
  const { error } = await supabase
    .from("presence")
    .update({ status: "hidden", building: null })
    .eq("user_id", userId);
  if (error) {
    // Not hidden on the server, so don't pretend it is on the phone.
    rememberGhostMode(false);
    throw new Error(strings(settingsStrings).changeGhostModeError);
  }
}

// `status` is what friends see from now on (see leaveGhostMode in features/settings).
export async function turnOffGhostMode(userId: string, status: SharedStatus): Promise<void> {
  const { error } = await supabase
    .from("presence")
    .update({ status, building: null })
    .eq("user_id", userId)
    .eq("status", "hidden");
  if (error) {
    // Still hidden on the server: the flag stays on.
    throw new Error(strings(settingsStrings).changeGhostModeError);
  }
  rememberGhostMode(false);
}

// The signed-in user's own status, for the settings screen.
export async function fetchMyStatus(userId: string): Promise<"hidden" | SharedStatus> {
  const { data, error } = await supabase
    .from("presence")
    .select("status")
    .eq("user_id", userId)
    .single<{ status: "hidden" | SharedStatus }>();
  if (error || data === null) {
    throw new Error(strings(presenceStrings).loadStatusError);
  }
  return data.status;
}
