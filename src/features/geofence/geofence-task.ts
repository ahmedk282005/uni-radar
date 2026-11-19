import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";

import { getSignedInUserId } from "@/features/auth/auth-api";
import { setMyStatus } from "@/features/presence/my-status";

import { applyGeofenceEvent, type GeofenceOutcome } from "./apply-geofence-event";
import { describeGeofenceEvent } from "./last-event";
import { saveLastEvent } from "./last-event-storage";
import { statusFromGeofenceEvent } from "./status-from-geofence-event";

export const GEOFENCE_TASK = "campus-geofence";

const OUTCOME_TEXT: Record<GeofenceOutcome, string> = {
  saved: "saved",
  "no-change": "no change needed",
  "signed-out": "not saved: signed out",
};

type GeofenceEventData = {
  eventType: Location.GeofencingEventType;
  // Which circle reported the event. Only its identifier is used, and it's never logged.
  region: Location.LocationRegion;
};

// Must run at module scope, from the entry file (index.ts): when the app is closed, Android
// starts the JavaScript without any screen, and the task has to exist when the event arrives.
TaskManager.defineTask<GeofenceEventData>(GEOFENCE_TASK, async ({ data, error }) => {
  const at = new Date().toISOString();
  if (error !== null) {
    saveLastEvent({ what: "Error from the phone", at, outcome: error.message });
    console.warn(`Geofence task failed: ${error.message}`);
    return;
  }

  const transition = data.eventType === Location.GeofencingEventType.Enter ? "enter" : "exit";
  // Every trip also brings two events that change nothing (see CAMPUS_CIRCLES). Android can
  // deliver them right after the one that mattered, so they're skipped instead of recorded,
  // where they would hide it.
  if (statusFromGeofenceEvent(transition, data.region.identifier) === null) {
    return;
  }

  const what = describeGeofenceEvent(transition, data.region.identifier);
  // Written before the network call: if it stays at "saving…", the task ran but the request
  // never finished (for example, because Android stopped the app).
  saveLastEvent({ what, at, outcome: "saving…" });

  try {
    const outcome = await applyGeofenceEvent(transition, data.region.identifier, {
      getSignedInUserId,
      // setMyStatus never changes a hidden row, so ghost mode also wins here.
      saveStatus: setMyStatus,
    });
    saveLastEvent({ what, at, outcome: OUTCOME_TEXT[outcome] });
  } catch (e) {
    // Expected with ghost mode on or without a connection. The next event or the switch sets
    // the status again.
    const message = e instanceof Error ? e.message : "unknown error";
    saveLastEvent({ what, at, outcome: `not saved: ${message}` });
    console.warn(`Geofence update not saved: ${message}`);
  }
});
