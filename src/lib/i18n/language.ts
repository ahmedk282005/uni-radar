import { I18nManager } from "react-native";

// The languages the app speaks. English is the fallback for every other phone language.
export type Language = "en" | "de";

// What someone picked in Settings: follow the phone (default) or always one language.
// Stored on this phone only, like light/dark mode.
export type LanguagePreference = "system" | Language;

// German was kept off until every screen had its German text (#154), so nobody saw an app that
// was half German and half English. Every screen has it now. Setting this back to false turns
// German off everywhere again (the Settings row hides itself too).
export const GERMAN_READY = true;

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
// React Native's I18nManager reports the phone's locale ("de_DE"); the JavaScript engine's Intl
// is the fallback. iOS may only report German once the app declares German in its native
// settings (CFBundleLocalizations): that is checked on a real iPhone (#154), and the Settings
// row lets anyone pick the language by hand either way.
// In unit tests it's always English, so tests don't change with the computer's language.
export function phoneLocale(): string | null {
  if (process.env.NODE_ENV === "test") {
    return null;
  }
  try {
    const fromPhone = I18nManager.getConstants().localeIdentifier;
    if (typeof fromPhone === "string" && fromPhone !== "") {
      return fromPhone;
    }
  } catch {
    // Not every platform has it (the local web build for visual checks doesn't): Intl below.
  }
  try {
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
