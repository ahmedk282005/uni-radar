import "@/lib/install-local-storage";

import { emptyRecord, type NudgeRecord } from "./missed-nudge";

// Stays on this phone, per account, like the building nudge's record.
const KEY = "uni-radar.missed-nudge";

export function loadNudgeRecord(userId: string): NudgeRecord {
  const stored = localStorage.getItem(KEY);
  if (stored === null) {
    return emptyRecord(userId);
  }
  try {
    const record = JSON.parse(stored) as NudgeRecord;
    return record.userId === userId ? record : emptyRecord(userId);
  } catch {
    return emptyRecord(userId);
  }
}

export function storeNudgeRecord(record: NudgeRecord): void {
  localStorage.setItem(KEY, JSON.stringify(record));
}
