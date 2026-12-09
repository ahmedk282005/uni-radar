import { useSyncExternalStore } from "react";

import {
  phoneLocale,
  readLanguagePreference,
  resolveLanguage,
  storeLanguagePreference,
  type Language,
  type LanguagePreference,
} from "./language";

// How the app's texts work (#154)
//
// Every feature keeps its texts in its own `strings.ts`, English and German side by side:
//
//   export const signInStrings = defineStrings({
//     en: { title: "Welcome back", minutesAgo: (n: number) => `${n} min ago` },
//     de: { title: "Willkommen zurück", minutesAgo: (n) => `vor ${n} Min.` },
//   });
//
// A screen reads them with `const s = useStrings(signInStrings)` and writes `{s.title}`; code
// outside a component uses `strings(signInStrings)`. TypeScript refuses a German table that
// misses a text or takes different parameters, so a new English text can't ship without its
// German one. One file per feature (not one big file) so threads working in parallel rarely
// touch the same lines.

// One text: plain, or a function when it has parts that change ("3 people at uni").
type Text = string | ((...args: never[]) => string);

export type StringTable = Record<string, Text>;

// The German table must have exactly the English table's texts, each taking the same parameters.
export type Translation<T extends StringTable> = {
  [K in keyof T]: T[K] extends (...args: infer A) => string ? (...args: A) => string : string;
};

export type Strings<T extends StringTable> = { en: T; de: Translation<T> };

export function defineStrings<T extends StringTable>(table: { en: T; de: NoInfer<Translation<T>> }): Strings<T> {
  return table;
}

// The current language lives here, outside React, so plain functions (status lines, headlines)
// can use it too. Components subscribe to it, so a change in Settings redraws every text at once.
// Read on first use rather than when this file loads, so the phone's storage is ready by then.
let preference: LanguagePreference | null = null;
let current: Language = "en";
const listeners = new Set<() => void>();

function load(): void {
  if (preference === null) {
    preference = readLanguagePreference();
    current = resolveLanguage(preference, phoneLocale());
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify(): void {
  listeners.forEach((listener) => listener());
}

export function currentLanguage(): Language {
  load();
  return current;
}

export function currentLanguagePreference(): LanguagePreference {
  load();
  return preference ?? "system";
}

// Settings → Language. Stored on this phone; every screen using useStrings redraws.
export function setLanguagePreference(next: LanguagePreference): void {
  preference = next;
  storeLanguagePreference(next);
  current = resolveLanguage(next, phoneLocale());
  notify();
}

// Tests only: pretend the app runs in this language, with German switched on.
export function setLanguageForTests(language: Language): void {
  preference = language;
  current = language;
  notify();
}

// The texts in the current language, for code outside components.
export function strings<T extends StringTable>(table: Strings<T>): T {
  // A Translation<T> has the same keys and call signatures as T.
  return table[currentLanguage()] as T;
}

// The texts in the current language, for components: redraws when the language changes.
export function useStrings<T extends StringTable>(table: Strings<T>): T {
  const language = useSyncExternalStore(subscribe, currentLanguage, currentLanguage);
  return table[language] as T;
}

export function useLanguage(): Language {
  return useSyncExternalStore(subscribe, currentLanguage, currentLanguage);
}

// "system", "en" or "de", for the Settings row.
export function useLanguagePreference(): LanguagePreference {
  return useSyncExternalStore(subscribe, currentLanguagePreference, currentLanguagePreference);
}
