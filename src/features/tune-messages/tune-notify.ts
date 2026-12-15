// Shows new TUNE messages as notifications (#333). They're local notifications: the phone itself
// shows them right after a check finds something new, so no server or push token is involved.
// The web version has none (tune-notify.web.ts).
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";

import { strings } from "@/lib/i18n/strings";

import { TUNE_KIND } from "./tune-kind";
import { tuneStrings } from "./strings";
import type { Notice } from "./tune-feed";

export const TUNE_NOTICES_SUPPORTED = true;

// Its own Android channel, so someone can mute TUNE messages in the phone's settings and keep
// plans and pings. High importance: an exam status is worth a banner, and it comes rarely.
const CHANNEL_ID = "tune";

async function prepare(): Promise<void> {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: strings(tuneStrings).channelName,
      importance: AndroidImportance.HIGH,
    });
  }
}

export type NoticePermission = "granted" | "blocked";

// "blocked" also when only the TUNE messages channel is switched off in Android's settings: then
// the phone drops exactly these notifications, and the switch in the app shouldn't pretend.
export async function noticePermission(): Promise<NoticePermission> {
  if (!(await Notifications.getPermissionsAsync()).granted) return "blocked";
  if (Platform.OS === "android") {
    const channel = await Notifications.getNotificationChannelAsync(CHANNEL_ID);
    if (channel !== null && channel.importance === AndroidImportance.NONE) return "blocked";
  }
  return "granted";
}

// Asks once (after a "no" only the phone's settings can allow it). On Android 13+ the channel
// must exist first, or the question isn't shown.
export async function askNoticePermission(): Promise<NoticePermission> {
  await prepare();
  const permission = await Notifications.getPermissionsAsync();
  if (permission.granted) return "granted";
  if (!permission.canAskAgain) return "blocked";
  return (await Notifications.requestPermissionsAsync()).granted ? "granted" : "blocked";
}

// Shows them now. Without permission nothing shows; the messages are still in the Wallet.
export async function showNotices(notices: readonly Notice[]): Promise<void> {
  if (notices.length === 0 || (await noticePermission()) !== "granted") {
    return;
  }
  await prepare();
  for (const notice of notices) {
    await Notifications.scheduleNotificationAsync({
      identifier: notice.id,
      content: { title: notice.title, body: notice.body, data: { kind: TUNE_KIND } },
      trigger: Platform.OS === "android" ? { channelId: CHANNEL_ID } : null,
    });
  }
}

// After signing out: this student's exam messages shouldn't stay on the lock screen.
export async function dismissNotices(): Promise<void> {
  const shown = await Notifications.getPresentedNotificationsAsync();
  await Promise.all(
    shown
      .filter((notification) => notification.request.identifier.startsWith("tune-"))
      .map((notification) => Notifications.dismissNotificationAsync(notification.request.identifier)),
  );
}
