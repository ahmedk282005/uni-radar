import type { LocationPermissionResponse } from "expo-location";

import { alwaysAllowLabel, type PhoneOs } from "@/lib/platform";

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

// Returns what's missing as a message for the user, or null when all is well (the same style
// as the validation functions in features/auth).
export function getForegroundProblem(
  foreground: Pick<LocationPermissionResponse, "granted" | "android" | "ios">,
): string | null {
  if (!foreground.granted) {
    return "Campus Radar needs location access for this. Allow it in the settings, then try again.";
  }
  // Android 12+ lets people pick "Approximate", which isn't enough for geofencing.
  if (foreground.android?.accuracy === "coarse") {
    return 'Turn on "Use precise location" for Campus Radar in the settings, then try again.';
  }
  // iPhones have the same choice ("Precise Location" off). With it off, iOS doesn't watch
  // circles at all, so detection would silently never fire.
  if (foreground.ios?.accuracy === "reduced") {
    return 'Turn on "Precise Location" for Campus Radar in the settings, then try again.';
  }
  return null;
}

export function getBackgroundProblem(
  background: Pick<LocationPermissionResponse, "granted">,
  os: PhoneOs,
): string | null {
  if (!background.granted) {
    return `Choose "${alwaysAllowLabel(os)}" for Campus Radar in the settings, then try again.`;
  }
  return null;
}
