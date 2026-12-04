import { Stack } from "expo-router";
import type { SymbolViewProps } from "expo-symbols";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Icon } from "@/components/Icon";
import { useTheme } from "@/theme/ThemeProvider";

import { AppText } from "./AppText";
import { Button } from "./Button";

type StatusScreenProps = {
  // "done": something worked (password saved, email confirmed). "problem": a link that can't be used.
  tone: "done" | "problem";
  title: string;
  text: string;
  button: { label: string; onPress: () => void };
  // Extra buttons under the main one (e.g. "Cancel").
  children?: ReactNode;
};

const ICONS: Record<StatusScreenProps["tone"], SymbolViewProps["name"]> = {
  done: { ios: "checkmark.circle.fill", android: "check_circle" },
  problem: { ios: "exclamationmark.triangle", android: "link_off" },
};

// A whole screen for one outcome, laid out like the welcome pages (round badge, big title, one
// button at the bottom). Used instead of a system pop-up, which looks different on every phone
// and in the browser and doesn't follow dark mode.
export function StatusScreen({ tone, title, text, button, children }: StatusScreenProps) {
  const { colors } = useTheme();
  const badgeColor = tone === "done" ? colors.hereSoft : colors.surfaceMuted;
  const iconColor = tone === "done" ? colors.here : colors.unknown;

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* The big title says it all; a header above it would only repeat the screen's name. */}
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.page}>
        <View style={[styles.badge, { backgroundColor: badgeColor }]}>
          <Icon name={ICONS[tone]} color={iconColor} size={64} />
        </View>
        <AppText variant="hero" style={styles.center} accessibilityRole="header">
          {title}
        </AppText>
        <AppText variant="body" tone="muted" style={[styles.center, styles.text]}>
          {text}
        </AppText>
      </View>
      <View style={styles.buttons}>
        <Button title={button.label} onPress={button.onPress} />
        {children}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  page: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32, gap: 20 },
  badge: { width: 128, height: 128, borderRadius: 64, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  center: { textAlign: "center" },
  text: { lineHeight: 24 },
  buttons: { paddingHorizontal: 24, paddingBottom: 24, gap: 8 },
});
