import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";

import { CAMPUS_CIRCLES } from "@/constants/campus";

import {
  getBackgroundProblem,
  getDetectionState,
  getForegroundProblem,
  type DetectionState,
} from "./detection-state";
import { GEOFENCE_TASK } from "./geofence-task";

export async function hasDetectionPermissions(): Promise<boolean> {
  const foreground = await Location.getForegroundPermissionsAsync();
  const background = await Location.getBackgroundPermissionsAsync();
  return getForegroundProblem(foreground) === null && getBackgroundProblem(background) === null;
}

export async function checkDetection(): Promise<DetectionState> {
  return getDetectionState({
    // Unlike Location.hasStartedGeofencingAsync, this doesn't throw on Android when
    // "Allow all the time" has been taken back.
    isRegistered: await TaskManager.isTaskRegisteredAsync(GEOFENCE_TASK),
    hasPermissions: await hasDetectionPermissions(),
    isLocationOn: await Location.hasServicesEnabledAsync(),
  });
}

// Shows the system dialogs. Returns null when everything is granted, otherwise what's missing.
export async function requestDetectionPermissions(): Promise<string | null> {
  // Android only offers background access once foreground access has been granted.
  const foreground = await Location.requestForegroundPermissionsAsync();
  const foregroundProblem = getForegroundProblem(foreground);
  if (foregroundProblem !== null) {
    return foregroundProblem;
  }

  const background = await Location.requestBackgroundPermissionsAsync();
  return getBackgroundProblem(background);
}

// Returns null when the circles are registered, otherwise what's missing.
//
// Registering makes the phone report straight away where you are, which can change the status.
// So this runs when the user turns detection on or it recovers from a pause, never on every
// app start.
export async function startCampusDetection(): Promise<string | null> {
  // With location off, Android would quietly skip the circles but still report them as started.
  if (!(await Location.hasServicesEnabledAsync())) {
    return "Your phone's location is off. Turn it on, then try again.";
  }

  await Location.startGeofencingAsync(GEOFENCE_TASK, CAMPUS_CIRCLES);
  return null;
}

export async function stopCampusDetection(): Promise<void> {
  // Not Location.stopGeofencingAsync: it throws on Android without "Allow all the time",
  // and detection must be stoppable even then.
  if (await TaskManager.isTaskRegisteredAsync(GEOFENCE_TASK)) {
    await TaskManager.unregisterTaskAsync(GEOFENCE_TASK);
  }
}
