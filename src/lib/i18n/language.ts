import { I18nManager, Platform } from "react-native";

// The languages the app speaks. English is the fallback for every other phone language.
export type Language = "en" | "de";

// What someone picked in Settings: follow the phone (default) or always one language.
// Stored on this phone only, like light/dark mode.
export type LanguagePreference = "system" | Language;

// German stays off until every screen has its German text (#154), so nobody sees an app that is
// half German and half English. Flip to true in the PR that translates the last screen.
export const GERMAN_READY = false;

const LANGUAGE_KEY = "uni-radar.language";

// Anything unexpected (nothing stored yet, an old value) means "follow the phone".
export function parseLanguagePreference(stored: string | null): LanguagePreference {
  return stored === "en" || stored === "de" ? stored : "system";
}

// The phone's storage, once the app has installed it (lib/install-local-storage, imported by the
// theme at start). Not imported here: unit tests import texts, and installing the real storage
// there breaks Jest. Without storage the app simply follows the phone.
function storage(): Storage | null {
  return typeof globalThis.localStorage === "undefined" ? null : globalThis.localStorage;
}

export function readLanguagePreference(): LanguagePreference {
  try {
    return parseLanguagePreference(storage()?.getItem(LANGUAGE_KEY) ?? null);
  } catch {
    return "system";
  }
}

export function storeLanguagePreference(preference: LanguagePreference): void {
  if (preference === "system") {
    storage()?.removeItem(LANGUAGE_KEY);
  } else {
    storage()?.setItem(LANGUAGE_KEY, preference);
  }
}

// "de", "de-DE", "de_AT" → German; everything else (also "en-DE": English on a German phone) →
// English. Only the language part counts, the region doesn't.
export function languageFromLocale(locale: string | null | undefined): Language {
  return locale !== null && locale !== undefined && /^de([-_]|$)/i.test(locale) ? "de" : "en";
}

// The phone's language, read without a new library (expo-localization would need a new build).
// Android tells React Native its locale directly. iPhones don't, so there it comes from the
// JavaScript engine's Intl, which follows the phone's language settings. Whether iOS reports
// German before the app declares German in its native settings is checked on a real iPhone
// (#154); the Settings row lets anyone pick the language by hand either way.
export function phoneLocale(): string | null {
  try {
    if (Platform.OS === "android") {
      const fromAndroid = I18nManager.getConstants().localeIdentifier;
      if (typeof fromAndroid === "string" && fromAndroid !== "") {
        return fromAndroid;
      }
    }
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return null;
  }
}

// The language to show: the person's pick, otherwise the phone's. Always English while German
// isn't ready.
export function resolveLanguage(
  preference: LanguagePreference,
  locale: string | null,
  germanReady: boolean = GERMAN_READY,
): Language {
  if (!germanReady) {
    return "en";
  }
  return preference === "system" ? languageFromLocale(locale) : preference;
}
