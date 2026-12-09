import { Platform } from "react-native";

// The web build: no longer published (retired Dec 9, 2026, iPhones have the app), but still run
// locally for visual checks (`npx expo start --web`). It has no background location; its
// Shortcuts setup (src/features/status-link) is left from when iPhones used it.
export const IS_WEB = Platform.OS === "web";

// Which phone the app runs on, for wording that differs (the web counts as an iPhone, since
// that's who uses it). Passed into pure functions so tests can check both phones.
export type PhoneOs = "ios" | "android";
export const PHONE_OS: PhoneOs = Platform.OS === "android" ? "android" : "ios";

// The name of the location option that lets detection run with the app closed, exactly as the
// phone's own settings and dialog call it.
export function alwaysAllowLabel(os: PhoneOs): string {
  return os === "ios" ? "Always" : "Allow all the time";
}
export const ALWAYS_ALLOW = alwaysAllowLabel(PHONE_OS);
