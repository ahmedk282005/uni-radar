// Also loaded by the Supabase client, but imported here too because the background tasks may
// use storage before anything else needs it.
import "@/lib/install-local-storage";

// Both values stay on this phone. Each remembers whose it is, so another account signed in on
// the same phone starts with sharing off.
const SHARING_KEY = "uni-radar.building-sharing";
export const LAST_BUILDING_KEY = "uni-radar.building-last";

// The building this phone last told the server, and when it last took a reading.
export type BuildingRecord = {
  userId: string;
  // What friends see now as far as this phone knows; null = no building.
  sent: string | null;
  sentAt: string | null;
  checkedAt: string | null;
};

function readJson<T>(key: string): T | null {
  const stored = localStorage.getItem(key);
  if (stored === null) {
    return null;
  }
  try {
    return JSON.parse(stored) as T;
  } catch {
    return null;
  }
}

// Off until the person turns it on in Settings (opt-in).
export function isBuildingSharingOn(userId: string): boolean {
  return readJson<{ userId: string }>(SHARING_KEY)?.userId === userId;
}

export function setBuildingSharing(userId: string, isOn: boolean): void {
  if (isOn) {
    localStorage.setItem(SHARING_KEY, JSON.stringify({ userId }));
  } else {
    localStorage.removeItem(SHARING_KEY);
  }
}

export function loadBuildingRecord(userId: string): BuildingRecord {
  const stored = readJson<BuildingRecord>(LAST_BUILDING_KEY);
  return stored !== null && stored.userId === userId
    ? stored
    : { userId, sent: null, sentAt: null, checkedAt: null };
}

export function storeBuildingRecord(record: BuildingRecord): void {
  localStorage.setItem(LAST_BUILDING_KEY, JSON.stringify(record));
}
