// Hands the reminders from reminder-plan.ts to the phone (#219). They're local notifications:
// the phone itself shows them at the set time, even with the app closed and without internet, so
// no server, push token or account is involved. The web version has none (reminders.web.ts).
import * as Notifications from "expo-notifications";
import { AndroidImportance, SchedulableTriggerInputTypes } from "expo-notifications";
import { Platform } from "react-native";

import { dateKey, needsRefresh } from "@/features/mensa/menu";
import { readCachedMenu, saveMenu } from "@/features/mensa/menu-cache";
import { fetchMenu } from "@/features/mensa/openmensa-api";
import { strings } from "@/lib/i18n/strings";

import { LUNCH_BUTTON, LUNCH_CATEGORY, planReminders, REMINDER_ID_PREFIX } from "./reminder-plan";
import { readReminderSettings } from "./reminder-settings";
import { reminderStrings } from "./strings";

export const REMINDERS_SUPPORTED = true;

// Its own Android channel, so someone can mute the daily reminders in the phone's settings and
// still get plans and pings ("default", push-registration.ts). Normal importance: a sound and
// an icon, but no banner over whatever they're doing, since it comes every day.
const CHANNEL_ID = "reminders";

async function prepare(): Promise<void> {
  const s = strings(reminderStrings);
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: s.channelName,
      importance: AndroidImportance.DEFAULT,
    });
  }
  // "Who's coming to lunch?" opens the app (use-notification-taps.ts), where "+ New plan" waits
  // with "Mensa" filled in: a plan shouldn't go out to a group without being seen first.
  await Notifications.setNotificationCategoryAsync(LUNCH_CATEGORY, [
    { identifier: LUNCH_BUTTON, buttonTitle: s.whosComingToLunch, options: { opensAppToForeground: true } },
  ]);
}

export type ReminderPermission = "granted" | "blocked";

export async function reminderPermission(): Promise<ReminderPermission> {
  return (await Notifications.getPermissionsAsync()).granted ? "granted" : "blocked";
}

// Asks once (after a "no" only the phone's settings can allow it). On Android 13+ the channel
// must exist first, or the question isn't shown.
export async function askReminderPermission(): Promise<ReminderPermission> {
  await prepare();
  const permission = await Notifications.getPermissionsAsync();
  if (permission.granted) return "granted";
  if (!permission.canAskAgain) return "blocked";
  return (await Notifications.requestPermissionsAsync()).granted ? "granted" : "blocked";
}

// The saved menu, fresh if it's old and the internet is there; the saved one otherwise.
async function menuDays() {
  const cached = readCachedMenu();
  const now = new Date();
  if (!needsRefresh(cached?.fetchedAt ?? null, now)) {
    return cached?.days ?? [];
  }
  try {
    const fresh = { days: await fetchMenu(dateKey(now)), fetchedAt: now };
    saveMenu(fresh);
    return fresh.days;
  } catch {
    return cached?.days ?? [];
  }
}

async function cancelOurs(): Promise<void> {
  const waiting = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    waiting
      .filter((request) => request.identifier.startsWith(REMINDER_ID_PREFIX))
      .map((request) => Notifications.cancelScheduledNotificationAsync(request.identifier)),
  );
}

async function reschedule(isSignedIn: boolean): Promise<void> {
  const settings = readReminderSettings();
  const isAnyOn = settings.mensa || settings.happyHour.length > 0;
  await cancelOurs();
  // Signed out: the next person on this phone shouldn't get this person's reminders.
  if (!isSignedIn || !isAnyOn || (await reminderPermission()) !== "granted") {
    return;
  }
  await prepare();
  const reminders = planReminders(settings, settings.mensa ? await menuDays() : [], new Date());
  for (const reminder of reminders) {
    await Notifications.scheduleNotificationAsync({
      identifier: reminder.id,
      content: {
        title: reminder.title,
        body: reminder.body,
        data: { kind: reminder.kind },
        ...(reminder.categoryId !== null ? { categoryIdentifier: reminder.categoryId } : {}),
      },
      trigger: { type: SchedulableTriggerInputTypes.DATE, date: reminder.at, channelId: CHANNEL_ID },
    });
  }
}

// One at a time: the app start, coming back to the app and a switch in Settings can all ask at
// once, and two runs side by side could schedule a day twice.
let queue: Promise<void> = Promise.resolve();

// Takes back every reminder of ours and sets the ones that should be waiting now: on every app
// start and return (the menu may have grown, the language changed), and after a Settings change.
export function rescheduleReminders(isSignedIn: boolean): Promise<void> {
  queue = queue.catch(() => {}).then(() => reschedule(isSignedIn));
  return queue;
}
