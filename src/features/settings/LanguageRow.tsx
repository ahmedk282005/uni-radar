import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { GERMAN_READY, type LanguagePreference } from "@/lib/i18n/language";
import { setLanguagePreference, useLanguagePreference, useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { settingsStrings } from "./strings";

// The languages by their own names, so someone who can't read the current one still finds theirs.
const OPTIONS: { value: LanguagePreference; label: string | null }[] = [
  { value: "system", label: null },
  { value: "de", label: "Deutsch" },
  { value: "en", label: "English" },
];

// German, English, or whatever the phone uses (the default, #154). Like the Appearance row.
export function LanguageRow() {
  const { colors } = useTheme();
  const s = useStrings(settingsStrings);
  const preference = useLanguagePreference();
  if (!GERMAN_READY) {
    return null;
  }
  return (
    <View style={styles.row}>
      <AppText variant="bodyStrong">{s.language}</AppText>
      <View style={[styles.segments, { backgroundColor: colors.surfaceMuted }]} accessibilityRole="radiogroup">
        {OPTIONS.map((option) => {
          const isSelected = preference === option.value;
          return (
            <Pressable
              key={option.value}
              onPress={() => setLanguagePreference(option.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              style={[styles.segment, isSelected && { backgroundColor: colors.surface }]}
            >
              <AppText variant={isSelected ? "bodyStrong" : "body"} tone={isSelected ? "primary" : "muted"}>
                {option.label ?? s.languageSystem}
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
