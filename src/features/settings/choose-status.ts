import { noteSharedStatus } from "@/features/geofence/campus-status";
import { turnOffGhostMode } from "@/features/presence/ghost-mode";
import { setMyStatus } from "@/features/presence/my-status";
import type { PresenceStatus } from "@/features/presence/types";

import { setGhostMode } from "./ghost-mode-switch";

// The three choices in the status sheet on the radar.
export type StatusChoice = PresenceStatus;

// Moves from the current status to the chosen one, whichever way that needs: ghost mode on,
// ghost mode off with the chosen status (so friends see it at once), or a plain status change.
export async function chooseStatus(
  userId: string,
  current: PresenceStatus,
  choice: StatusChoice,
): Promise<void> {
  if (choice === current) {
    return;
  }
  if (choice === "hidden") {
    await setGhostMode(userId, true);
    return;
  }
  if (current === "hidden") {
    await turnOffGhostMode(userId, choice);
    // So the background sync doesn't send it again.
    noteSharedStatus(userId, choice);
    return;
  }
  await setMyStatus(userId, choice);
}
