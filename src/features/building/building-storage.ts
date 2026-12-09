// Also loaded by the Supabase client, but imported here too because the background tasks may
// use storage before anything else needs it.
import "@/lib/install-local-storage";

import type { PromptRecord } from "./building-prompt";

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

// Screens that show the setting and stay mounted (the Settings tab) listen here, so a change
// made elsewhere (the radar's card) shows at once instead of after a restart.
const sharingListeners = new Set<() => void>();

export function subscribeBuildingSharing(listener: () => void): () => void {
  sharingListeners.add(listener);
  return () => {
    sharingListeners.delete(listener);
  };
}

export function setBuildingSharing(userId: string, isOn: boolean): void {
  if (isOn) {
    localStorage.setItem(SHARING_KEY, JSON.stringify({ userId }));
  } else {
    localStorage.removeItem(SHARING_KEY);
  }
  sharingListeners.forEach((listener) => listener());
}

const PROMPT_KEY = "uni-radar.building-prompt";

// The nudge to turn sharing on (#202): how often it was dismissed, and when last.
export function loadPromptRecord(userId: string): PromptRecord {
  const stored = readJson<PromptRecord>(PROMPT_KEY);
  return stored !== null && stored.userId === userId ? stored : { userId, dismissals: 0, lastDismissedAt: null };
}

export function storePromptRecord(record: PromptRecord): void {
  localStorage.setItem(PROMPT_KEY, JSON.stringify(record));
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
