import { INNER_CIRCLE_ID, OUTER_CIRCLE_ID } from "@/constants/campus";
import { formatTime } from "@/features/presence/status-display";

import type { GeofenceTransition } from "./status-from-geofence-event";

// The newest geofence event, kept on the phone only so people can see what detection last
// did. Only what happened and when: never a position, and never more than one event.
export type LastEvent = {
  what: string;
  // ISO timestamp, so it survives being stored as text.
  at: string;
  outcome: string;
};

export function describeGeofenceEvent(
  transition: GeofenceTransition,
  circleId: string | undefined,
): string {
  if (circleId === INNER_CIRCLE_ID) {
    return transition === "enter" ? "Arrived on campus" : "Left the inner circle";
  }
  if (circleId === OUTER_CIRCLE_ID) {
    return transition === "exit" ? "Left campus" : "Entered the outer circle";
  }
  return "Event from an unknown circle";
}

// "17:42" for today, "18.11. 17:42" for an earlier day.
export function formatEventTime(at: Date, now: Date): string {
  const isToday =
    at.getFullYear() === now.getFullYear() &&
    at.getMonth() === now.getMonth() &&
    at.getDate() === now.getDate();
  if (isToday) {
    return formatTime(at);
  }
  // Months are 0-based in JavaScript.
  return `${at.getDate()}.${at.getMonth() + 1}. ${formatTime(at)}`;
}

export function formatLastEvent(event: LastEvent, now: Date): string {
  return `${event.what} at ${formatEventTime(new Date(event.at), now)} · ${event.outcome}`;
}
