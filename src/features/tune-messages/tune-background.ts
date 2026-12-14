// The background check for new TUNE messages (#333). It uses the same background runs as the
// campus re-check (expo-background-task, already in the installed app, so this ships as an
// over-the-air update): Android's WorkManager runs it every 15 minutes at best, often later;
// iPhones run it when they see fit, sometimes only hours later. Opening the app always checks.
import * as BackgroundTask from "expo-background-task";
import * as TaskManager from "expo-task-manager";

import { TUNE_TASK } from "./tune-task-name";

// Must stay the same as the campus re-check's (campus-detection.ts): all background tasks share
// one scheduled run, and it uses the interval of the task registered last, so a longer one here
// would slow down campus detection too.
const CHECK_INTERVAL_MINUTES = 15;

// Registering again only updates it, so this is safe to repeat.
export async function startTuneChecks(): Promise<void> {
  if (!(await TaskManager.isTaskRegisteredAsync(TUNE_TASK))) {
    await BackgroundTask.registerTaskAsync(TUNE_TASK, { minimumInterval: CHECK_INTERVAL_MINUTES });
  }
}

export async function stopTuneChecks(): Promise<void> {
  if (await TaskManager.isTaskRegisteredAsync(TUNE_TASK)) {
    await BackgroundTask.unregisterTaskAsync(TUNE_TASK);
  }
}
