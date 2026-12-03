import { INNER_CIRCLE_ID, OUTER_CIRCLE_ID } from "@/constants/campus";
import { formatDayTime } from "@/lib/time";

import type { GeofenceTransition } from "./status-from-geofence-event";

// A short log of what automatic detection did, kept on the phone only, so a campus test can
// show where an arrival or departure got lost. What happened and when: never a position.
// Cleared on sign-out and when detection is turned off.
export type LogEntry = {
  // ISO timestamp, so it survives being stored as text.
  at: string;
  text: string;
};

export const MAX_LOG_ENTRIES = 40;

// Newest first; the oldest entries drop off.
export function appendEntry(log: LogEntry[], entry: LogEntry): LogEntry[] {
  return [entry, ...log].slice(0, MAX_LOG_ENTRIES);
}

export function describeGeofenceEvent(
  transition: GeofenceTransition,
  circleId: string | undefined,
): string {
  const circle =
    circleId === INNER_CIRCLE_ID ? "Inner circle" : circleId === OUTER_CIRCLE_ID ? "Outer circle" : "Unknown circle";
  return `${circle}: ${transition === "enter" ? "inside" : "outside"}`;
}

export function formatEntry(entry: LogEntry, now: Date): string {
  return `${formatDayTime(new Date(entry.at), now)}  ${entry.text}`;
}
