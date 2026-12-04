import * as Location from "expo-location";

import { withTimeout } from "@/lib/with-timeout";

import { MAX_ACCURACY_M, type Reading } from "./nearest-building";

// A background task only gets a few seconds; a fix that takes longer is given up.
const FIX_TIMEOUT_MS = 8000;
// A position the phone found in the last minute (e.g. for the geofence event that started
// this run) is as good as a new one and costs nothing.
const RECENT_MS = 60 * 1000;

// One position for the building check; throws if the phone has none in time. The result only lives
// in memory: never store, log or send it (CLAUDE.md privacy rules 1 and 3).
export async function readPosition(): Promise<Reading> {
  const recent = await Location.getLastKnownPositionAsync({ maxAge: RECENT_MS, requiredAccuracy: MAX_ACCURACY_M });
  const position =
    recent ??
    (await withTimeout(
      Location.getCurrentPositionAsync({
        // GPS plus Wi-Fi: "Balanced" is only good to about 100 m, far coarser than a building.
        accuracy: Location.Accuracy.High,
        // Runs in the background too, where a dialog must never pop up.
        mayShowUserSettingsDialog: false,
      }),
      FIX_TIMEOUT_MS,
      "no position from the phone in time",
    ));
  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracy: position.coords.accuracy,
  };
}
