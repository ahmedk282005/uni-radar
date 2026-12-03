import { lastCampusStatus, noteSharedStatus } from "@/features/geofence/campus-status";
import { turnOffGhostMode, turnOnGhostMode } from "@/features/presence/ghost-mode";
import type { SharedStatus } from "@/features/presence/types";

// Turning ghost mode off shows what automatic detection last saw (at uni or not) straight
// away, instead of "not at uni" until the next campus report. Without detection there is
// nothing to go on, so it's "not at uni"; the manual switch is right there.
export async function setGhostMode(userId: string, isOn: boolean): Promise<void> {
  if (isOn) {
    await turnOnGhostMode(userId);
    return;
  }
  const status: SharedStatus = lastCampusStatus(userId) ?? "not_at_uni";
  await turnOffGhostMode(userId, status);
  noteSharedStatus(userId, status);
}
