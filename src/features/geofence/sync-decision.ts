import type { SharedStatus } from "@/features/presence/types";

// While someone stays on campus, "at uni" is re-confirmed on the server this often, so the
// 12 h "Unknown" rule only hits people whose phone really stopped reporting.
export const REFRESH_AFTER_MS = 60 * 60 * 1000;

// What the phone knows about automatic detection for one user. Kept on the phone only.
//
// `campus` is what the campus circles last said; `saved` is the last of those values that
// reached the server. Keeping both means a status that couldn't be saved (no network, app
// stopped mid-request) is simply saved on the next run, and a value that didn't change is
// never sent again, so the manual switch isn't overwritten by repeated reports.
export type DetectionRecord = {
  userId: string;
  campus: SharedStatus | null;
  campusAt: string | null;
  saved: SharedStatus | null;
  // When the server last accepted or confirmed `saved`.
  savedAt: string | null;
};

export type SyncAction =
  | { kind: "none" }
  // Set the status (a real arrival or departure, or one that couldn't be saved before).
  | { kind: "save"; status: SharedStatus }
  // Still on campus: only refresh updated_at, and only if the server still says "at uni".
  | { kind: "refresh" };

// What the server said about a save or refresh.
//   ok        → done
//   unchanged → nothing to change: ghost mode is on, or (refresh only) the status isn't
//               "at uni" any more, e.g. because of the manual switch
//   failed    → not reached the server; try again next time
export type SyncResult = "ok" | "unchanged" | "failed";

export function emptyRecord(userId: string): DetectionRecord {
  return { userId, campus: null, campusAt: null, saved: null, savedAt: null };
}

// A record that belongs to someone else (another account signed in on this phone) is
// treated as empty.
export function recordFor(stored: DetectionRecord | null, userId: string): DetectionRecord {
  return stored !== null && stored.userId === userId ? stored : emptyRecord(userId);
}

export function withCampusStatus(
  record: DetectionRecord,
  status: SharedStatus,
  now: Date,
): DetectionRecord {
  return { ...record, campus: status, campusAt: now.toISOString() };
}

export function decideSync(record: DetectionRecord, now: Date): SyncAction {
  if (record.campus === null) {
    return { kind: "none" };
  }
  if (record.campus !== record.saved) {
    return { kind: "save", status: record.campus };
  }
  // Only after the circles have confirmed "inside" again since the last save: refreshing on
  // an old report would keep someone "at uni" whose departure was missed.
  if (
    record.campus === "at_uni" &&
    isNewer(record.campusAt, record.savedAt) &&
    isOlderThan(record.savedAt, REFRESH_AFTER_MS, now)
  ) {
    return { kind: "refresh" };
  }
  return { kind: "none" };
}

export function applySyncResult(
  record: DetectionRecord,
  action: SyncAction,
  result: SyncResult,
  now: Date,
): DetectionRecord {
  if (action.kind === "none" || result === "failed") {
    return record;
  }
  // "unchanged" also counts as done: while ghost mode is on there's nothing to send, and
  // leaving ghost mode sets the status from `campus` again.
  const saved = action.kind === "save" ? action.status : record.saved;
  return { ...record, saved, savedAt: now.toISOString() };
}

function isNewer(a: string | null, b: string | null): boolean {
  if (a === null) {
    return false;
  }
  return b === null || new Date(a).getTime() > new Date(b).getTime();
}

function isOlderThan(iso: string | null, ms: number, now: Date): boolean {
  if (iso === null) {
    return true;
  }
  return now.getTime() - new Date(iso).getTime() >= ms;
}

// The status just shown to friends by some other path (leaving ghost mode), so the sync
// doesn't send it again.
export function withSavedStatus(record: DetectionRecord, status: SharedStatus, now: Date): DetectionRecord {
  return { ...record, saved: status, savedAt: now.toISOString() };
}
