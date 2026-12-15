import * as LocalAuthentication from "expo-local-authentication";

import { IS_WEB } from "@/lib/platform";

import { pickBiometricKind, type BiometricKind } from "./lock-rules";

// The only file that talks to expo-local-authentication (Face ID / fingerprint, #241). The phone
// does the check itself: the app only learns "yes" or "no", never anything about the face or
// finger.

// Which kind the phone has set up, "none" if it has no Face ID / fingerprint or none is enrolled.
export async function biometricKind(): Promise<BiometricKind> {
  if (IS_WEB) {
    return "none";
  }
  const [hasHardware, isEnrolled, types] = await Promise.all([
    LocalAuthentication.hasHardwareAsync(),
    LocalAuthentication.isEnrolledAsync(),
    LocalAuthentication.supportedAuthenticationTypesAsync(),
  ]);
  if (!hasHardware || !isEnrolled) {
    return "none";
  }
  return pickBiometricKind({
    face: types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION),
    fingerprint: types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT),
    iris: types.includes(LocalAuthentication.AuthenticationType.IRIS),
  });
}

// "unlocked": the check passed. "cancelled": the person closed the prompt (no message needed).
// "too-many-tries": the phone wants its own code first. "unavailable": the phone can't check at
// all any more (Face ID and the phone's code were removed), so the lock must not trap anyone.
// "failed": anything else; offer to try again.
export type UnlockResult = "unlocked" | "cancelled" | "too-many-tries" | "unavailable" | "failed";

// True while the Face ID / fingerprint prompt is open. Android's "use PIN" screen is a separate
// window, so the app briefly counts as "in the background": the lock ignores that trip.
let authenticating = false;

export function isAuthenticating(): boolean {
  return authenticating;
}

export async function authenticate(promptMessage: string, cancelLabel: string): Promise<UnlockResult> {
  authenticating = true;
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel,
      // The phone's own PIN / passcode works too, so a sore finger or a mask never locks anyone
      // out of their own app.
      disableDeviceFallback: false,
    });
    if (result.success) {
      return "unlocked";
    }
    switch (result.error) {
      case "user_cancel":
      case "system_cancel":
      case "app_cancel":
      case "user_fallback":
        return "cancelled";
      case "lockout":
        return "too-many-tries";
      case "not_enrolled":
      case "not_available":
      case "passcode_not_set":
        return "unavailable";
      default:
        return "failed";
    }
  } catch {
    return "failed";
  } finally {
    authenticating = false;
  }
}
