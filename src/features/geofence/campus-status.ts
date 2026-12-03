import type { SharedStatus } from "@/features/presence/types";

import { loadRecord, storeRecord } from "./detection-storage";
import { recordFor, withSavedStatus } from "./sync-decision";

// What the campus circles last said for this user; null when detection is off or hasn't
// reported yet. Reports keep being recorded during ghost mode, so this is up to date.
export function lastCampusStatus(userId: string): SharedStatus | null {
  return recordFor(loadRecord(), userId).campus;
}

// Tells the sync that friends now see `status`, so it isn't sent again.
export function noteSharedStatus(userId: string, status: SharedStatus): void {
  storeRecord(withSavedStatus(recordFor(loadRecord(), userId), status, new Date()));
}
