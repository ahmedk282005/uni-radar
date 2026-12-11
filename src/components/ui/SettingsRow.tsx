import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View, type AccessibilityRole } from "react-native";

import { Icon } from "@/components/Icon";
import { useTheme } from "@/theme/ThemeProvider";

import { AppText } from "./AppText";

// What sits at the right edge, so people can tell before tapping what will happen:
// a chevron opens something inside the app, an arrow leaves for the browser, a tray downloads.
type Accessory = "chevron" | "external" | "download" | "none";

const ICONS = {
  chevron: { ios: "chevron.right", android: "chevron_right" },
  external: { ios: "arrow.up.right", android: "open_in_new" },
  download: { ios: "square.and.arrow.down", android: "download" },
} as const;

type SettingsRowProps = {
  title: string;
  // A short line under the title, only for state right now ("Blocked in your phone's settings").
  subtitle?: string;
  // The current value on the right, e.g. a name or an emoji.
  value?: ReactNode;
  accessory?: Accessory;
  // "danger" for Delete account, "primary" for Sign out.
  tone?: "default" | "primary" | "danger";
  isBusy?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
  accessibilityRole?: AccessibilityRole;
  accessibilityLabel?: string;
  accessibilityHint?: string;
};

// One tappable line in a Settings card (#297). Every row that opens, links or acts looks the
// same, like the lists in the phone's own settings, instead of a mix of outlined buttons, text
// buttons and rows.
export function SettingsRow({
  title,
  subtitle,
  value,
  accessory = "chevron",
  tone = "default",
  isBusy = false,
  onPress,
  onLongPress,
  accessibilityRole = "button",
  accessibilityLabel,
  accessibilityHint,
}: SettingsRowProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={isBusy || (onPress === undefined && onLongPress === undefined)}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceMuted }]}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ busy: isBusy }}
    >
      <View style={styles.text}>
        <AppText variant="bodyStrong" tone={tone === "default" ? undefined : tone}>
          {title}
        </AppText>
        {subtitle !== undefined && <AppText variant="caption">{subtitle}</AppText>}
      </View>
      {typeof value === "string" ? (
        <AppText tone="muted" numberOfLines={1} style={styles.value}>
          {value}
        </AppText>
      ) : (
        value
      )}
      {isBusy ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        accessory !== "none" && <Icon name={ICONS[accessory]} size={18} color={colors.textMuted} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // 52 pt tall with one line: above the 44 pt touch minimum, like the switch rows next to it.
  row: { flexDirection: "row", alignItems: "center", minHeight: 52, paddingHorizontal: 16, paddingVertical: 12, gap: 10 },
  text: { flex: 1, gap: 2 },
  value: { maxWidth: "50%" },
});
