import type { SharedStatus } from "@/features/presence/types";

import type { BuildingRecord } from "./building-storage";

// A reading costs a few seconds of GPS, so returning to the app every minute doesn't take a
// new one each time. Background re-checks are 15 minutes or more apart anyway.
export const MIN_CHECK_GAP_MS = 2 * 60 * 1000;

export type BuildingStep =
  // Nothing to do.
  | { kind: "none" }
  // Take a reading and share the building it finds.
  | { kind: "check" }
  // Sharing was turned off: remove the building friends still see.
  | { kind: "clear" };

type Situation = {
  isSharingOn: boolean;
  isGhostModeOn: boolean;
  // What the campus circles last said, and the last status that reached the server.
  campus: SharedStatus | null;
  saved: SharedStatus | null;
  // When the server last accepted a status. A status save also removes the building there.
  savedAt: string | null;
  record: BuildingRecord;
  now: Date;
};

export function decideBuildingStep(s: Situation): BuildingStep {
  // Ghost mode wins (CLAUDE.md privacy rule 4): no reading, nothing sent.
  if (s.isGhostModeOn) {
    return { kind: "none" };
  }
  // Location is only looked at while the campus circles say "on campus" (privacy rule 5). When
  // the status isn't "at uni", the server holds no building either.
  if (s.campus !== "at_uni" || s.saved !== "at_uni") {
    return { kind: "none" };
  }
  if (!s.isSharingOn) {
    return s.record.sent !== null ? { kind: "clear" } : { kind: "none" };
  }
  if (isStatusNewer(s) || !isWithin(s.record.checkedAt, MIN_CHECK_GAP_MS, s.now)) {
    return { kind: "check" };
  }
  return { kind: "none" };
}

// The building friends see right now, as far as this phone knows. A status save on the server
// (arriving, the manual switch) removes the building there, even if this phone sent one before.
export function buildingOnServer(s: Pick<Situation, "savedAt" | "record">): string | null {
  return isStatusNewer(s) ? null : s.record.sent;
}

function isStatusNewer(s: Pick<Situation, "savedAt" | "record">): boolean {
  if (s.savedAt === null) {
    return false;
  }
  return s.record.sentAt === null || new Date(s.savedAt).getTime() > new Date(s.record.sentAt).getTime();
}

function isWithin(iso: string | null, ms: number, now: Date): boolean {
  return iso !== null && now.getTime() - new Date(iso).getTime() < ms;
}
