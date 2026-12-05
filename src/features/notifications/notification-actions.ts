// Buttons under notifications (#24): "I'm in" / "Not today" under a plan. The pure parts, kept
// apart from expo-notifications so they can be tested.
import type { PlanAnswer } from "@/features/plans/types";

// The background task that receives button presses while the app is closed (index.ts).
export const NOTIFICATION_TASK = "notification-buttons";

// Sent by the server with plan notifications (supabase/functions/plan-notify).
export const PLAN_CATEGORY = "plan";

export const PLAN_BUTTONS: readonly { identifier: string; buttonTitle: string; answer: PlanAnswer }[] = [
  { identifier: "plan-in", buttonTitle: "I'm in", answer: "in" },
  { identifier: "plan-out", buttonTitle: "Not today", answer: "out" },
];

export type PlanButtonPress = {
  planId: number;
  answer: PlanAnswer;
  // To take the notification away once answered (Android leaves it after a button press).
  notificationId: string;
};

function field(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>)[key] : undefined;
}

// The notification's data. In the app it arrives as an object (`data`); in the background task
// on Android as JSON text (`dataString`), because expo-notifications only converts it for the app.
function notificationData(content: unknown): unknown {
  const data = field(content, "data");
  if (typeof data === "object" && data !== null) {
    return data;
  }
  const text = field(content, "dataString");
  if (typeof text !== "string") {
    return null;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

// A press on a plan's "I'm in" / "Not today", or null for anything else (a tap on the
// notification itself, other notifications, or a notification that merely arrived).
export function planButtonPress(response: unknown): PlanButtonPress | null {
  const button = PLAN_BUTTONS.find((b) => b.identifier === field(response, "actionIdentifier"));
  if (button === undefined) {
    return null;
  }
  const request = field(field(response, "notification"), "request");
  const notificationId = field(request, "identifier");
  const data = notificationData(field(request, "content"));
  const planId = Number(field(data, "planId"));
  if (field(data, "kind") !== "plan" || !Number.isSafeInteger(planId) || planId <= 0 || typeof notificationId !== "string") {
    return null;
  }
  return { planId, answer: button.answer, notificationId };
}
