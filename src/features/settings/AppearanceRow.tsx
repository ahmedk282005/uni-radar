import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import type { AppearancePreference } from "@/theme/appearance";
import { settingsStrings } from "./strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

const OPTIONS: { value: AppearancePreference; label: "appearanceSystem" | "appearanceLight" | "appearanceDark" }[] = [
  { value: "system", label: "appearanceSystem" },
  { value: "light", label: "appearanceLight" },
  { value: "dark", label: "appearanceDark" },
];

// Light, dark, or whatever the phone uses (the default).
export function AppearanceRow() {
  const { colors, preference, setPreference } = useTheme();
  const s = useStrings(settingsStrings);
  return (
    <View style={styles.row}>
      <AppText variant="bodyStrong">{s.appearance}</AppText>
      <View
        style={[styles.segments, { backgroundColor: colors.surfaceMuted }]}
        accessibilityRole="radiogroup"
      >
        {OPTIONS.map((option) => {
          const isSelected = preference === option.value;
          return (
            <Pressable
              key={option.value}
              onPress={() => setPreference(option.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              style={[styles.segment, isSelected && { backgroundColor: colors.surface }]}
            >
              <AppText variant={isSelected ? "bodyStrong" : "body"} tone={isSelected ? "primary" : "muted"}>
                {s[option.label]}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { padding: 16, gap: 10 },
  segments: { flexDirection: "row", padding: 4, borderRadius: 14 },
  segment: { flex: 1, minHeight: 40, alignItems: "center", justifyContent: "center", borderRadius: 10 },
});
