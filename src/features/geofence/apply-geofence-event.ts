import type { SharedStatus } from "@/features/presence/types";

import { statusFromGeofenceEvent, type GeofenceTransition } from "./status-from-geofence-event";

// Passed in rather than imported, so the tests can use fakes instead of the real Supabase client.
export type GeofenceEventActions = {
  getSignedInUserId: () => Promise<string | null>;
  saveStatus: (userId: string, status: SharedStatus) => Promise<void>;
};

// Everything the background task does with an event. Errors from saveStatus are passed on
// to the caller.
export async function applyGeofenceEvent(
  transition: GeofenceTransition,
  circleId: string | undefined,
  { getSignedInUserId, saveStatus }: GeofenceEventActions,
): Promise<void> {
  const status = statusFromGeofenceEvent(transition, circleId);
  if (status === null) {
    return;
  }

  // An event can still arrive after signing out, and then there's no one to update.
  const userId = await getSignedInUserId();
  if (userId === null) {
    return;
  }

  await saveStatus(userId, status);
}
