import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider as NavigationThemeProvider,
  type Theme as NavigationTheme,
} from "expo-router";
import { StatusBar } from "expo-status-bar";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Appearance, useColorScheme } from "react-native";

import {
  readAppearance,
  resolveScheme,
  storeAppearance,
  type AppearancePreference,
} from "./appearance";
import { darkColors, lightColors, type ThemeColors } from "./colors";

type ThemeState = {
  colors: ThemeColors;
  scheme: "light" | "dark";
  preference: AppearancePreference;
  setPreference: (preference: AppearancePreference) => void;
};

const ThemeContext = createContext<ThemeState | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<AppearancePreference>(readAppearance);
  const system = useColorScheme();

  // Native parts the app doesn't draw itself (dialogs, keyboards, date pickers) follow this.
  // "unspecified" hands the decision back to the phone. Not available on the web.
  useEffect(() => {
    if (typeof Appearance.setColorScheme === "function") {
      Appearance.setColorScheme(preference === "system" ? "unspecified" : preference);
    }
  }, [preference]);

  const scheme = resolveScheme(preference, system);
  const colors = scheme === "dark" ? darkColors : lightColors;

  const navigationTheme = useMemo<NavigationTheme>(() => {
    const base = scheme === "dark" ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.primary,
        background: colors.background,
        card: colors.background,
        text: colors.text,
        border: colors.border,
        notification: colors.danger,
      },
    };
  }, [scheme, colors]);

  const value: ThemeState = {
    colors,
    scheme,
    preference,
    setPreference: (next) => {
      storeAppearance(next);
      setPreferenceState(next);
    },
  };

  return (
    <ThemeContext.Provider value={value}>
      <NavigationThemeProvider value={navigationTheme}>
        <StatusBar style={scheme === "dark" ? "light" : "dark"} />
        {children}
      </NavigationThemeProvider>
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeState {
  const value = useContext(ThemeContext);
  if (value === null) {
    throw new Error("useTheme must be used inside <ThemeProvider>.");
  }
  return value;
}

// Styles that depend on the colours: `const styles = useStyles(makeStyles)`, with
// `makeStyles(colors)` defined once at the bottom of the file.
export function useStyles<T>(makeStyles: (colors: ThemeColors) => T): T {
  const { colors } = useTheme();
  return useMemo(() => makeStyles(colors), [colors, makeStyles]);
}
