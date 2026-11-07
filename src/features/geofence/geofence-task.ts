import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";

import { getSignedInUserId } from "@/features/auth/auth-api";
import { setMyStatus } from "@/features/presence/my-status";

import { applyGeofenceEvent } from "./apply-geofence-event";

export const GEOFENCE_TASK = "campus-geofence";

type GeofenceEventData = {
  eventType: Location.GeofencingEventType;
  // Which circle reported the event. Only its identifier is used, and it's never logged.
  region: Location.LocationRegion;
};

// Must run at module scope, from the entry file (index.ts): when the app is closed, Android
// starts the JavaScript without any screen, and the task has to exist when the event arrives.
TaskManager.defineTask<GeofenceEventData>(GEOFENCE_TASK, async ({ data, error }) => {
  if (error !== null) {
    console.warn(`Geofence task failed: ${error.message}`);
    return;
  }

  const transition = data.eventType === Location.GeofencingEventType.Enter ? "enter" : "exit";
  try {
    await applyGeofenceEvent(transition, data.region.identifier, {
      getSignedInUserId,
      // setMyStatus never changes a hidden row, so ghost mode also wins here.
      saveStatus: setMyStatus,
    });
  } catch (e) {
    // Expected with ghost mode on or without a connection. There's no screen to show it on,
    // and the next event or the switch sets the status again.
    console.warn(`Geofence update not saved: ${e instanceof Error ? e.message : "unknown error"}`);
  }
});
