// Pure rules for push notifications, kept apart from expo-notifications so they can be tested.

// What Expo's getExpoPushTokenAsync returns, e.g. "ExponentPushToken[xxxxxxxx]". The database
// checks the same pattern (supabase/migrations/…_push_tokens.sql).
const EXPO_PUSH_TOKEN = /^Expo(nent)?PushToken\[[A-Za-z0-9_-]+\]$/;

export function isExpoPushToken(value: string): boolean {
  return value.length <= 200 && EXPO_PUSH_TOKEN.test(value);
}

// The phone remembers which account turned notifications on, as "<userId>:<token>", so the
// next person signing in on the same phone doesn't inherit the setting.
export function encodeStoredToken(userId: string, token: string): string {
  return `${userId}:${token}`;
}

export function tokenForUser(stored: string | null, userId: string): string | null {
  if (stored === null || !stored.startsWith(`${userId}:`)) {
    return null;
  }
  const token = stored.slice(userId.length + 1);
  return isExpoPushToken(token) ? token : null;
}

// What Settings shows:
//  "on"      turned on here and the phone allows notifications
//  "blocked" turned on here, but notifications were switched off in the phone's settings
//  "off"     not turned on here
export type NotificationsState = "on" | "blocked" | "off";

export function notificationsState(hasToken: boolean, permissionGranted: boolean): NotificationsState {
  if (!hasToken) {
    return "off";
  }
  return permissionGranted ? "on" : "blocked";
}
