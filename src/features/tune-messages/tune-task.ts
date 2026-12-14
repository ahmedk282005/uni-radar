// The background check for new TUNE messages (#333). Like the campus tasks, it's defined at
// module scope from the entry file (index.ts), so it exists when Android starts the JavaScript
// without any screen.
import * as BackgroundTask from "expo-background-task";
import * as TaskManager from "expo-task-manager";

import { checkTuneMessages } from "./check-tune";
import { TUNE_TASK } from "./tune-task-name";

// Background runs come every 15 minutes at best; a check from the app a moment ago is enough.
const MIN_AGE_MS = 10 * 60 * 1000;

TaskManager.defineTask(TUNE_TASK, async () => {
  await checkTuneMessages(MIN_AGE_MS);
  return BackgroundTask.BackgroundTaskResult.Success;
});
