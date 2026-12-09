import * as Device from "expo-device";
import { Platform } from "react-native";

import { languageFromLocale, phoneLocale, type Language } from "@/lib/i18n/language";

// The web build: no longer published (retired Dec 9, 2026, iPhones have the app), but still run
// locally for visual checks (`npx expo start --web`). It has no background location; its
// Shortcuts setup (src/features/status-link) is left from when iPhones used it.
export const IS_WEB = Platform.OS === "web";

// Tablets (iPads, Android tablets) don't run automatic detection: most have no GPS and guess
// their position from Wi-Fi, and they lie in a bag or at home. On Dec 9 the owner's iPad said
// "not at uni" two minutes after his phone said "at uni", and the phone, which only sends
// changes, never corrected it. One phone per person decides; tablets just show the radar.
export const IS_TABLET = Device.deviceType === Device.DeviceType.TABLET;
export const CAN_DETECT = !IS_WEB && !IS_TABLET;

// Which phone the app runs on, for wording that differs (the web counts as an iPhone, since
// that's who uses it). Passed into pure functions so tests can check both phones.
export type PhoneOs = "ios" | "android";
export const PHONE_OS: PhoneOs = Platform.OS === "android" ? "android" : "ios";

// The name of the location option that lets detection run with the app closed, exactly as the
// phone's own settings and dialog call it. Those are in the phone's language, whatever language
// the app is set to, so a German phone gets the German button name even in English text.
export function alwaysAllowLabel(os: PhoneOs, phoneLanguage: Language = "en"): string {
  if (phoneLanguage === "de") {
    return os === "ios" ? "Immer" : "Immer zulassen";
  }
  return os === "ios" ? "Always" : "Allow all the time";
}
// The phone's own language, for quoting its settings and dialogs (not the app's language).
export const PHONE_LANGUAGE: Language = languageFromLocale(phoneLocale());
export const ALWAYS_ALLOW = alwaysAllowLabel(PHONE_OS, PHONE_LANGUAGE);

// The switch that turns approximate location into exact location, as each phone names it.
export function preciseLocationLabel(os: PhoneOs, phoneLanguage: Language = "en"): string {
  if (phoneLanguage === "de") {
    return os === "ios" ? "Genauer Standort" : "Genauen Standort verwenden";
  }
  return os === "ios" ? "Precise Location" : "Use precise location";
}
export const PRECISE_LOCATION = preciseLocationLabel(PHONE_OS, PHONE_LANGUAGE);
