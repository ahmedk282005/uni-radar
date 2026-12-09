import "@/lib/install-local-storage";

import { useSyncExternalStore } from "react";

// Whether the app lock (#241) is on: a setting of this phone, like Face ID itself, so it's kept
// on the phone and never sent to the server. Off until someone turns it on.
const SETTINGS_KEY = "uni-radar.app-lock";

let current: boolean | null = null;
const listeners = new Set<() => void>();

export function readAppLockEnabled(): boolean {
  if (current === null) {
    current = localStorage.getItem(SETTINGS_KEY) === "on";
  }
  return current;
}

export function saveAppLockEnabled(enabled: boolean): void {
  current = enabled;
  if (enabled) {
    localStorage.setItem(SETTINGS_KEY, "on");
  } else {
    localStorage.removeItem(SETTINGS_KEY);
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAppLockEnabled(): boolean {
  return useSyncExternalStore(subscribe, readAppLockEnabled, readAppLockEnabled);
}
