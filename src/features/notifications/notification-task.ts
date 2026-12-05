// Pressing "I'm in" under a plan's notification while the app is closed or in the background:
// Android starts the JavaScript without any screen and runs this task (expo-notifications). Like
// the geofence tasks, it must be defined at module scope from the entry file (index.ts).
import * as Notifications from "expo-notifications";
import * as TaskManager from "expo-task-manager";

import { NOTIFICATION_TASK } from "./notification-actions";
import { handleNotificationResponse } from "./notification-responses";

// Also runs when a notification merely arrives while the app is in the background; only button
// presses are acted on.
TaskManager.defineTask<Notifications.NotificationTaskPayload>(NOTIFICATION_TASK, async ({ data }) => {
  await handleNotificationResponse(data);
});

Notifications.registerTaskAsync(NOTIFICATION_TASK).catch(() => {});
