import "@/lib/install-local-storage";

// Light or dark: follow the phone (default), or always one of them. Stored on this phone only.
export type AppearancePreference = "system" | "light" | "dark";

const APPEARANCE_KEY = "uni-radar.appearance";

// Anything unexpected (nothing stored yet, an old value) means "follow the phone".
export function parseAppearance(stored: string | null): AppearancePreference {
  return stored === "light" || stored === "dark" ? stored : "system";
}

export function readAppearance(): AppearancePreference {
  return parseAppearance(localStorage.getItem(APPEARANCE_KEY));
}

export function storeAppearance(preference: AppearancePreference): void {
  if (preference === "system") {
    localStorage.removeItem(APPEARANCE_KEY);
  } else {
    localStorage.setItem(APPEARANCE_KEY, preference);
  }
}

// The scheme to draw: the choice, or the phone's setting (light if it reports none).
export function resolveScheme(
  preference: AppearancePreference,
  system: "light" | "dark" | null | undefined,
): "light" | "dark" {
  if (preference !== "system") {
    return preference;
  }
  return system === "dark" ? "dark" : "light";
}
