import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";

import { updateBuilding } from "@/features/building/update-building";
import { IS_TABLET } from "@/lib/platform";

import { describeGeofenceEvent } from "./detection-log";
import { addLogEntry } from "./detection-storage";
import { runSync } from "./run-sync";
import { statusFromGeofenceEvent } from "./status-from-geofence-event";
import { GEOFENCE_TASK } from "./task-names";

type GeofenceEventData = {
  eventType: Location.GeofencingEventType;
  // Which circle reported the event. Only its identifier is used, and it's never logged.
  region: Location.LocationRegion;
};

// Must run at module scope, from the entry file (index.ts): when the app is closed, Android
// starts the JavaScript without any screen, and the task has to exist when the event arrives.
TaskManager.defineTask<GeofenceEventData>(GEOFENCE_TASK, async ({ data, error }) => {
  // A tablet that had detection on before it became phone-only: its reports are ignored, and
  // the next app open or background check turns detection off there (keepDetectionRunning).
  if (IS_TABLET) {
    return;
  }
  if (error !== null) {
    addLogEntry(`Error from the phone: ${error.message}`);
    return;
  }

  const transition = data.eventType === Location.GeofencingEventType.Enter ? "enter" : "exit";
  const circleId = data.region.identifier;
  addLogEntry(describeGeofenceEvent(transition, circleId));

  // Most events change nothing (see CAMPUS_CIRCLES); the sync still runs, to retry anything
  // that couldn't be saved earlier.
  await runSync(statusFromGeofenceEvent(transition, circleId));
  // After the status, so a slow position fix never delays the arrival itself.
  await updateBuilding();
});
