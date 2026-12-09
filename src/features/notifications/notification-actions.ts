// Buttons under notifications (#24): "I'm in" / "Not today" under a plan. The pure parts, kept
// apart from expo-notifications so they can be tested.
import type { Href } from "expo-router";

import type { PlanAnswer } from "@/features/plans/types";
import { LUNCH_BUTTON, MENSA_REMINDER_KIND } from "@/features/reminders/reminder-plan";

// The background task that receives button presses while the app is closed (index.ts).
export const NOTIFICATION_TASK = "notification-buttons";

// Sent by the server with plan notifications (supabase/functions/plan-notify).
export const PLAN_CATEGORY = "plan";

// The words on the buttons are in notifications/strings.ts (buttonImIn, buttonNotToday), because
// they follow the app's language (#155).
export const PLAN_BUTTONS: readonly { identifier: string; answer: PlanAnswer }[] = [
  { identifier: "plan-in", answer: "in" },
  { identifier: "plan-out", answer: "out" },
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

// Sent by the server with friend request notifications (supabase/functions/friend-request-notify).
export const FRIEND_REQUEST_KIND = "friend-request";

// A tap that should open a particular screen (#99).
export type NotificationTap = {
  // To handle each tap once: it can arrive both as the app's "last response" and through the
  // listener (use-notification-taps.ts).
  notificationId: string;
  // The Groups tab, where friend requests wait at the top with Accept / Not now; or the radar
  // with "+ New plan" open and "Mensa" filled in (#219).
  href: Href;
  // For the Campus tab: which part to show (it opens where it was left otherwise).
  campusPart?: "mensa";
};

// "Who's coming to lunch?" under the 11:00 Mensa reminder: the radar reads `plan=lunch` and opens
// "+ New plan" (index.tsx), so the person sees the plan before it goes to their group.
export const LUNCH_PLAN_HREF: Href = { pathname: "/", params: { plan: "lunch" } };

// Where tapping a notification leads, or null to just open the app where it was (plans, waves,
// arrivals, happy hour). Friend requests have no buttons, so any
// response to one is a tap on the notification itself.
export function notificationTap(response: unknown): NotificationTap | null {
  const request = field(field(response, "notification"), "request");
  const notificationId = field(request, "identifier");
  const data = notificationData(field(request, "content"));
  if (typeof notificationId !== "string") {
    return null;
  }
  const kind = field(data, "kind");
  if (kind === FRIEND_REQUEST_KIND) {
    return { notificationId, href: "/groups" };
  }
  if (kind === MENSA_REMINDER_KIND) {
    // The button asks who's coming; a tap on the reminder itself shows the whole menu.
    return field(response, "actionIdentifier") === LUNCH_BUTTON
      ? { notificationId, href: LUNCH_PLAN_HREF }
      : { notificationId, href: "/campus", campusPart: "mensa" };
  }
  return null;
}
