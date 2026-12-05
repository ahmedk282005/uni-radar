import { useSyncExternalStore } from "react";
import { AccessibilityInfo } from "react-native";

// The phone's "less motion" setting: "Remove animations" on Android, "Reduce Motion" on iPhone
// (the web version gets it from the browser, which asks iOS). With it on, nothing in the app
// slides, fades or turns: things simply appear where they belong.
//
// One answer for the whole app, kept up to date while the app is open. It's read synchronously,
// so a friend who appears on the radar gets the right answer on their very first frame (asking
// the phone per item is async, and every new item would start with "motion is fine").
let reduceMotion = false;
let isWatching = false;
const listeners = new Set<() => void>();

function update(value: boolean) {
  if (value === reduceMotion) {
    return;
  }
  reduceMotion = value;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  // Starts with the first screen that needs it and keeps watching for the rest of the session.
  if (!isWatching) {
    isWatching = true;
    AccessibilityInfo.isReduceMotionEnabled().then(update).catch(() => {});
    AccessibilityInfo.addEventListener("reduceMotionChanged", update);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return reduceMotion;
}

// True when the phone asks for less motion. The component re-renders when the setting changes.
export function useReduceMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
