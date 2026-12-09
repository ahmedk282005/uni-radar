// Turning push notifications on and off on this phone (#23). The web version (iPhones until
// the iOS app) has no push: see push-registration.web.ts.
import "@/lib/install-local-storage";

import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";

import { PLAN_BUTTONS, PLAN_CATEGORY } from "./notification-actions";
import { registerPushToken, unregisterPushToken } from "./notifications-api";
import { encodeStoredToken, isExpoPushToken, notificationsState, tokenForUser, type NotificationsState } from "./push-token";
import { currentLanguage, strings } from "@/lib/i18n/strings";
import { notificationStrings } from "./strings";

export const PUSH_SUPPORTED = true;

const TOKEN_KEY = "uni-radar.push-token";
// Must match the channelId the server sends with (supabase/functions/_shared/expo-push.ts).
const ANDROID_CHANNEL_ID = "default";

// Notifications that arrive while the app is open are shown too (by default they'd be hidden).
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Android groups notifications into channels the person can mute in the phone's settings.
// It has to exist before asking for permission, or Android 13+ doesn't show the question.
async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== "android") {
    return;
  }
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: strings(notificationStrings).channelName,
    importance: AndroidImportance.HIGH,
  });
}

// The buttons under a plan's notification (#24). The phone stores them, so notifications get
// them even while the app is closed. They answer without opening the app (notification-task.ts).
async function ensureButtons(): Promise<void> {
  const s = strings(notificationStrings);
  await Notifications.setNotificationCategoryAsync(
    PLAN_CATEGORY,
    PLAN_BUTTONS.map(({ identifier, answer }) => ({
      identifier,
      buttonTitle: answer === "in" ? s.buttonImIn : s.buttonNotToday,
      options: { opensAppToForeground: false },
    })),
  );
}

async function prepareNotifications(): Promise<void> {
  await ensureAndroidChannel();
  await ensureButtons();
}

// Expo's token for this app install. Needs the EAS project id so tokens belong to our project.
async function currentPushToken(): Promise<string> {
  const projectId: unknown = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (typeof projectId !== "string") {
    throw new Error(strings(notificationStrings).noProjectId);
  }
  try {
    return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  } catch {
    // Typical causes: no internet, or a phone/emulator without Google Play services.
    throw new Error(strings(notificationStrings).setupError);
  }
}

function platformName(): "android" | "ios" {
  return Platform.OS === "ios" ? "ios" : "android";
}

function storedToken(userId: string): string | null {
  return tokenForUser(localStorage.getItem(TOKEN_KEY), userId);
}

async function permissionGranted(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}

export async function readNotificationsState(userId: string): Promise<NotificationsState> {
  return notificationsState(storedToken(userId) !== null, await permissionGranted());
}

// Asks for permission (once; after a "no" only the phone's settings can allow it) and
// registers this phone. Returns "blocked" when the phone doesn't allow notifications.
export async function turnOnNotifications(userId: string): Promise<NotificationsState> {
  await prepareNotifications();
  const permission = await Notifications.getPermissionsAsync();
  const granted = permission.granted || (permission.canAskAgain && (await Notifications.requestPermissionsAsync()).granted);
  if (!granted) {
    return "blocked";
  }
  const token = await currentPushToken();
  await registerPushToken(token, platformName(), currentLanguage());
  localStorage.setItem(TOKEN_KEY, encodeStoredToken(userId, token));
  return "on";
}

export async function turnOffNotifications(userId: string): Promise<void> {
  const token = storedToken(userId);
  if (token !== null) {
    await unregisterPushToken(token);
  }
  localStorage.removeItem(TOKEN_KEY);
}

// On every app start while notifications are on: tokens can change (rarely), and the server
// keeps the date of last use. Quietly does nothing offline; the next start tries again.
export async function refreshPushToken(userId: string): Promise<void> {
  const oldToken = storedToken(userId);
  if (oldToken === null || !(await permissionGranted())) {
    return;
  }
  await prepareNotifications();
  const token = await currentPushToken();
  await registerPushToken(token, platformName(), currentLanguage());
  if (token !== oldToken) {
    localStorage.setItem(TOKEN_KEY, encodeStoredToken(userId, token));
    await unregisterPushToken(oldToken);
  }
}

// Sign-out: the next person on this phone mustn't get this account's notifications. Needs the
// session, so it runs before signing out. Never throws: signing out matters more.
export async function forgetPushTokenOnSignOut(): Promise<void> {
  const stored = localStorage.getItem(TOKEN_KEY);
  localStorage.removeItem(TOKEN_KEY);
  const token = stored?.slice(stored.indexOf(":") + 1) ?? "";
  if (stored === null || !isExpoPushToken(token)) {
    return;
  }
  try {
    await unregisterPushToken(token);
  } catch {
    // Offline: the row stays until this phone registers for someone else, Expo reports the
    // token dead, or the account is deleted. Notifications would still reach this phone.
  }
}
