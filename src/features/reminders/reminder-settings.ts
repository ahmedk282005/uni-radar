import "@/lib/install-local-storage";

import { useSyncExternalStore } from "react";

import { parseReminderSettings, type ReminderSettings } from "./reminder-plan";

// Which reminders are on: kept on this phone only, like the reminders themselves (#219). Nothing
// about them reaches the server.
const SETTINGS_KEY = "uni-radar.reminders";

let current: ReminderSettings | null = null;
const listeners = new Set<() => void>();

export function readReminderSettings(): ReminderSettings {
  if (current === null) {
    current = parseReminderSettings(localStorage.getItem(SETTINGS_KEY));
  }
  return current;
}

export function saveReminderSettings(next: ReminderSettings): void {
  current = next;
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useReminderSettings(): ReminderSettings {
  return useSyncExternalStore(subscribe, readReminderSettings, readReminderSettings);
}
