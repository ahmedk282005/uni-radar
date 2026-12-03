import * as BackgroundTask from "expo-background-task";
import * as TaskManager from "expo-task-manager";

import { keepDetectionRunning } from "./campus-detection";
import { RECHECK_TASK } from "./task-names";

// The periodic background re-check (Android: WorkManager, every 15 minutes or more). Defined at
// module scope from the entry file, like the geofence task, so it exists when the app is closed.
TaskManager.defineTask(RECHECK_TASK, async () => {
  await keepDetectionRunning("background");
  return BackgroundTask.BackgroundTaskResult.Success;
});
