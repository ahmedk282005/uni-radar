import { useEffect } from "react";
import { AppState } from "react-native";

import { useLanguage } from "@/lib/i18n/strings";

import { useReminderSettings } from "./reminder-settings";
import { rescheduleReminders } from "./reminders";

// Keeps the phone's reminders (#219) up to date: on app start, whenever the app comes back to the
// front (a new week's menu, another day ahead), after a switch in Settings and when the language
// changes (their texts are fixed when they're set). Failures are ignored: the next open tries again.
// `isSignedIn` is null while that isn't known yet: nothing happens until it is.
export function useReminderUpkeep(isSignedIn: boolean | null): void {
  const language = useLanguage();
  const settings = useReminderSettings();

  useEffect(() => {
    if (isSignedIn === null) return;
    rescheduleReminders(isSignedIn).catch(() => {});
  }, [isSignedIn, language, settings]);

  useEffect(() => {
    if (isSignedIn === null) return;
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") rescheduleReminders(isSignedIn).catch(() => {});
    });
    return () => listener.remove();
  }, [isSignedIn]);
}
