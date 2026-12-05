// What happens when someone presses a button under a notification (#24). Runs in the app (the
// listener below) and in the background task (notification-task.ts) when the app is closed.
import * as Notifications from "expo-notifications";
import { useEffect } from "react";

import { answerPlan } from "@/features/plans/plans-api";

import { planButtonPress } from "./notification-actions";

// "I'm in" / "Not today" answers the plan without opening the app, then takes the notification
// away. With the app in the background, Android hands the same press to both the task and the
// listener, so it can run twice: answering again changes nothing. If answering fails (offline,
// plan called off), the notification stays, so the press can be tried again.
export async function handleNotificationResponse(response: unknown): Promise<void> {
  const press = planButtonPress(response);
  if (press === null) {
    return;
  }
  try {
    await answerPlan(press.planId, press.answer);
  } catch {
    return;
  }
  await Notifications.dismissNotificationAsync(press.notificationId).catch(() => {});
}

// For the root layout: button presses while the app is open.
export function useNotificationResponses(): void {
  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      handleNotificationResponse(response).catch(() => {});
    });
    return () => subscription.remove();
  }, []);
}
