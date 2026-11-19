import type { SharedStatus } from "@/features/presence/types";

import { statusFromGeofenceEvent, type GeofenceTransition } from "./status-from-geofence-event";

// Passed in rather than imported, so the tests can use fakes instead of the real Supabase client.
export type GeofenceEventActions = {
  getSignedInUserId: () => Promise<string | null>;
  saveStatus: (userId: string, status: SharedStatus) => Promise<void>;
};

export type GeofenceOutcome = "saved" | "no-change" | "signed-out";

// Everything the background task does with an event. Errors from saveStatus are passed on
// to the caller.
export async function applyGeofenceEvent(
  transition: GeofenceTransition,
  circleId: string | undefined,
  { getSignedInUserId, saveStatus }: GeofenceEventActions,
): Promise<GeofenceOutcome> {
  const status = statusFromGeofenceEvent(transition, circleId);
  if (status === null) {
    return "no-change";
  }

  // An event can still arrive after signing out, and then there's no one to update.
  const userId = await getSignedInUserId();
  if (userId === null) {
    return "signed-out";
  }

  await saveStatus(userId, status);
  return "saved";
}
