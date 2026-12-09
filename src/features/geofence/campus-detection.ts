import * as BackgroundTask from "expo-background-task";
import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";

import { CAMPUS_CIRCLES } from "@/constants/campus";
import { updateBuilding } from "@/features/building/update-building";
import { strings } from "@/lib/i18n/strings";
import { IS_TABLET, PHONE_OS } from "@/lib/platform";

import {
  getBackgroundProblem,
  getDetectionState,
  getForegroundProblem,
  type DetectionState,
} from "./detection-state";
import {
  addLogEntry,
  clearDetectionStorage,
  getLastReRegister,
  loadRecord,
  setLastReRegister,
} from "./detection-storage";
import { RECHECK_ON_OPEN_MS, shouldReRegister } from "./recheck-policy";
import { runSync } from "./run-sync";
import { detectionStrings } from "./strings";
import { GEOFENCE_TASK, RECHECK_TASK } from "./task-names";

// Android runs it every 15 minutes at best, often later; see recheck-policy.ts for what it does.
const RECHECK_INTERVAL_MINUTES = 15;

export async function hasDetectionPermissions(): Promise<boolean> {
  const foreground = await Location.getForegroundPermissionsAsync();
  const background = await Location.getBackgroundPermissionsAsync();
  return getForegroundProblem(foreground) === null && getBackgroundProblem(background, PHONE_OS) === null;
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
  // Android only offers background access once foreground access has been granted; iOS
  // likewise only offers "Always" after "While Using the App".
  const foreground = await Location.requestForegroundPermissionsAsync();
  const foregroundProblem = getForegroundProblem(foreground);
  if (foregroundProblem !== null) {
    return foregroundProblem;
  }

  const background = await Location.requestBackgroundPermissionsAsync();
  return getBackgroundProblem(background, PHONE_OS);
}

// Registers the circles (again). The phone then reports straight away whether it's inside or
// outside each one; the sync only sends a status that actually differs from the saved one.
async function registerCircles(reason: string): Promise<void> {
  await Location.startGeofencingAsync(GEOFENCE_TASK, CAMPUS_CIRCLES);
  setLastReRegister(new Date());
  addLogEntry(`Checked where the phone is (${reason})`);
}

// The background re-check. Registering it again only updates it, so this is safe to repeat.
async function registerRecheck(): Promise<void> {
  await BackgroundTask.registerTaskAsync(RECHECK_TASK, { minimumInterval: RECHECK_INTERVAL_MINUTES });
}

// Turning detection on. Returns null when it's running, otherwise what's missing.
export async function startCampusDetection(): Promise<string | null> {
  // With location off, Android would quietly skip the circles but still report them as started.
  if (!(await Location.hasServicesEnabledAsync())) {
    return strings(detectionStrings).locationOffTurnOn;
  }

  // A fresh start: the first report from the circles is then always saved.
  clearDetectionStorage();
  addLogEntry("Automatic detection turned on");
  await registerCircles("turned on");
  await registerRecheck();
  return null;
}

// Keeps detection healthy whenever the app is opened or a background run happens:
//   - registers the circles again if it's been a while (repairs circles the phone dropped,
//     corrects a missed arrival or departure, and applies changed circles after an update),
//   - retries a status that couldn't be saved.
// Does nothing while detection is off or paused. Never throws.
export async function keepDetectionRunning(reason: "app opened" | "background"): Promise<void> {
  try {
    if (IS_TABLET) {
      // Tablets that had it on before detection became phone-only (see IS_TABLET).
      if (await TaskManager.isTaskRegisteredAsync(GEOFENCE_TASK)) {
        await stopCampusDetection();
      }
      return;
    }
    if ((await checkDetection()) !== "on") {
      return;
    }
    await runSync(null);
    const campus = loadRecord()?.campus ?? null;
    const gap = reason === "app opened" ? RECHECK_ON_OPEN_MS : undefined;
    if (shouldReRegister(campus, getLastReRegister(), new Date(), gap)) {
      await registerCircles(reason);
    }
    await updateBuilding();
    if (reason === "app opened") {
      // Covers phones that had detection on before the re-check existed.
      await registerRecheck();
    }
  } catch (e) {
    addLogEntry(`Check failed (${reason}): ${e instanceof Error ? e.message : "unknown error"}`);
  }
}

export async function stopCampusDetection(): Promise<void> {
  try {
    // Not Location.stopGeofencingAsync: it throws on Android without "Allow all the time",
    // and detection must be stoppable even then.
    if (await TaskManager.isTaskRegisteredAsync(GEOFENCE_TASK)) {
      await TaskManager.unregisterTaskAsync(GEOFENCE_TASK);
    }
    if (await TaskManager.isTaskRegisteredAsync(RECHECK_TASK)) {
      await BackgroundTask.unregisterTaskAsync(RECHECK_TASK);
    }
  } finally {
    // Also when stopping failed: nothing of this user's detection should stay on the phone.
    clearDetectionStorage();
  }
}
