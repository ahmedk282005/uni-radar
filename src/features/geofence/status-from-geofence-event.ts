import { INNER_CIRCLE_ID, OUTER_CIRCLE_ID } from "@/constants/campus";
import type { SharedStatus } from "@/features/presence/types";

export type GeofenceTransition = "enter" | "exit";

// Decides what a geofence event means for the user's status; null means "leave it as it is".
//
// GPS can wobble back and forth across one circle's edge, but not across both circles at
// once. So arriving only counts at the inner circle and leaving only counts at the outer
// one, which means crossings in the ring between them can't make the status flicker.
//
// `circleId` can be undefined because the identifier is optional in expo-location's types.
export function statusFromGeofenceEvent(
  transition: GeofenceTransition,
  circleId: string | undefined,
): SharedStatus | null {
  if (transition === "enter" && circleId === INNER_CIRCLE_ID) {
    return "at_uni";
  }
  if (transition === "exit" && circleId === OUTER_CIRCLE_ID) {
    return "not_at_uni";
  }
  return null;
}
