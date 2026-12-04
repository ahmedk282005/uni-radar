import { StyleSheet, View } from "react-native";

import { useTheme } from "@/theme/ThemeProvider";

import { AppText } from "./AppText";
import { Button } from "./Button";

type InfoCardProps = {
  title: string;
  text: string;
  // "warning" for something that stopped working (e.g. detection paused).
  tone?: "info" | "warning";
  primary: { label: string; onPress: () => void };
  secondary?: { label: string; onPress: () => void };
};

// A prompt on the radar: one thing to do, one way to dismiss it.
export function InfoCard({ title, text, tone = "info", primary, secondary }: InfoCardProps) {
  const { colors } = useTheme();
  const accent = tone === "warning" ? colors.unknown : colors.accent;

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.stripe, { backgroundColor: accent }]} />
      <View style={styles.body}>
        <AppText variant="heading">{title}</AppText>
        <AppText variant="caption" style={styles.text}>
          {text}
        </AppText>
        <View style={styles.actions}>
          <Button title={primary.label} onPress={primary.onPress} style={styles.button} />
          {secondary !== undefined && (
            <Button title={secondary.label} onPress={secondary.onPress} variant="plain" />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, overflow: "hidden" },
  stripe: { width: 5 },
  body: { flex: 1, padding: 16 },
  text: { marginTop: 4 },
  actions: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 12 },
  button: { minHeight: 44, paddingHorizontal: 16 },
});
