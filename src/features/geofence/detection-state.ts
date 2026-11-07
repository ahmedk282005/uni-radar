import type { LocationPermissionResponse } from "expo-location";

// "needs-permission" and "location-off" mean detection is turned on, but the phone can't
// watch the circles right now.
export type DetectionState = "off" | "on" | "needs-permission" | "location-off";

type DetectionCheck = {
  // A registered task is what remembers the user's choice, so there's no separate setting
  // that could disagree with what the phone is actually doing.
  isRegistered: boolean;
  hasPermissions: boolean;
  isLocationOn: boolean;
};

export function getDetectionState({
  isRegistered,
  hasPermissions,
  isLocationOn,
}: DetectionCheck): DetectionState {
  if (!isRegistered) {
    return "off";
  }
  if (!hasPermissions) {
    return "needs-permission";
  }
  if (!isLocationOn) {
    return "location-off";
  }
  return "on";
}

// When a missing permission or the location setting comes back, the task is still registered
// but the phone may no longer be watching the circles, so they have to be registered again.
export function needsRestart(previous: DetectionState | null, next: DetectionState): boolean {
  return next === "on" && (previous === "needs-permission" || previous === "location-off");
}

// Returns what's missing as a message for the user, or null when all is well (the same style
// as the validation functions in features/auth).
export function getForegroundProblem(
  foreground: Pick<LocationPermissionResponse, "granted" | "android">,
): string | null {
  if (!foreground.granted) {
    return "Uni Radar needs location access for this. Allow it in the settings, then try again.";
  }
  // Android 12+ lets people pick "Approximate", which isn't enough for geofencing.
  if (foreground.android?.accuracy === "coarse") {
    return 'Turn on "Use precise location" for Uni Radar in the settings, then try again.';
  }
  return null;
}

export function getBackgroundProblem(
  background: Pick<LocationPermissionResponse, "granted">,
): string | null {
  if (!background.granted) {
    return 'Choose "Allow all the time" for Uni Radar in the settings, then try again.';
  }
  return null;
}
