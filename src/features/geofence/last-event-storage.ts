// Also loaded by the Supabase client, but imported here too because the background task
// may write before anything else needs it.
import "expo-sqlite/localStorage/install";

import type { LastEvent } from "./last-event";

const STORAGE_KEY = "uni-radar.last-geofence-event";

// Overwritten every time, so there's never more than one event on the phone.
export function saveLastEvent(event: LastEvent): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(event));
}

export function getLastEvent(): LastEvent | null {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === null) {
    return null;
  }
  try {
    return JSON.parse(stored) as LastEvent;
  } catch {
    return null;
  }
}

export function clearLastEvent(): void {
  localStorage.removeItem(STORAGE_KEY);
}
