// Also loaded by the Supabase client, but imported here too because the background tasks may
// use storage before anything else needs it.
import "@/lib/install-local-storage";

import { LAST_BUILDING_KEY } from "@/features/building/building-storage";

import { appendEntry, type LogEntry } from "./detection-log";
import type { DetectionRecord } from "./sync-decision";

const RECORD_KEY = "uni-radar.detection-record";
const LOG_KEY = "uni-radar.detection-log";
const LAST_REREGISTER_KEY = "uni-radar.detection-last-reregister";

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

export function loadRecord(): DetectionRecord | null {
  return readJson<DetectionRecord>(RECORD_KEY);
}

export function storeRecord(record: DetectionRecord): void {
  localStorage.setItem(RECORD_KEY, JSON.stringify(record));
}

export function getLog(): LogEntry[] {
  return readJson<LogEntry[]>(LOG_KEY) ?? [];
}

export function addLogEntry(text: string, now: Date = new Date()): void {
  // Development builds also print it, so the emulator lab can follow along in logcat. The
  // entries never contain a position (CLAUDE.md privacy rule 3).
  if (__DEV__) {
    console.log(`[detection] ${text}`);
  }
  localStorage.setItem(LOG_KEY, JSON.stringify(appendEntry(getLog(), { at: now.toISOString(), text })));
}

export function getLastReRegister(): Date | null {
  const stored = localStorage.getItem(LAST_REREGISTER_KEY);
  return stored === null ? null : new Date(stored);
}

export function setLastReRegister(at: Date): void {
  localStorage.setItem(LAST_REREGISTER_KEY, at.toISOString());
}

// Everything automatic detection kept on this phone: on sign-out and when it's turned off.
export function clearDetectionStorage(): void {
  localStorage.removeItem(RECORD_KEY);
  localStorage.removeItem(LOG_KEY);
  localStorage.removeItem(LAST_REREGISTER_KEY);
  localStorage.removeItem(LAST_BUILDING_KEY);
}
