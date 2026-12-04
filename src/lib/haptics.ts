import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

// Small vibrations that confirm a tap (#18). Every call is fire-and-forget: a phone without a
// vibration motor, or an error from the native side, must never break the button that was tapped.
//
// On Android we use the system's own haptic feedback (performHapticFeedback) instead of the
// vibration motor directly: it feels like the rest of Android and follows the phone's
// "Touch feedback" setting, so people who turned vibrations off feel nothing.
// The web version stays silent: iPhone browsers can't vibrate, and Android browsers only buzz.
export type HapticKind = "tap" | "toggleOn" | "toggleOff" | "success" | "error";

const ANDROID: Record<HapticKind, Haptics.AndroidHaptics> = {
  tap: Haptics.AndroidHaptics.Virtual_Key,
  toggleOn: Haptics.AndroidHaptics.Toggle_On,
  toggleOff: Haptics.AndroidHaptics.Toggle_Off,
  success: Haptics.AndroidHaptics.Confirm,
  error: Haptics.AndroidHaptics.Reject,
};

function playOnIos(kind: HapticKind): Promise<void> {
  switch (kind) {
    case "success":
      return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    case "error":
      return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    case "toggleOn":
    case "toggleOff":
      return Haptics.selectionAsync();
    case "tap":
      return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }
}

export function haptic(kind: HapticKind): void {
  let pending: Promise<void>;
  try {
    if (Platform.OS === "android") {
      pending = Haptics.performAndroidHapticsAsync(ANDROID[kind]);
    } else if (Platform.OS === "ios") {
      pending = playOnIos(kind);
    } else {
      return;
    }
  } catch {
    // An older app build without the native module throws here (OTA update on an old APK).
    return;
  }
  pending.catch(() => {
    // Nothing to tell the user: the tap itself worked.
  });
}
