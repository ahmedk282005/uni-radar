// The web version (iPhones until the iOS app) gets no push notifications: browsers on iPhone
// only allow web push for home-screen apps with a separate setup, and the iPhone app (#19)
// will bring real notifications. Same functions as push-registration.ts, doing nothing.
import type { NotificationsState } from "./push-token";

export const PUSH_SUPPORTED = false;

export async function readNotificationsState(_userId: string): Promise<NotificationsState> {
  return "off";
}

export async function turnOnNotifications(_userId: string): Promise<NotificationsState> {
  return "off";
}

export async function turnOffNotifications(_userId: string): Promise<void> {}

export async function refreshPushToken(_userId: string): Promise<void> {}

export async function forgetPushTokenOnSignOut(): Promise<void> {}
