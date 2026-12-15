import { Pressable, StyleSheet, Text, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/ThemeProvider";

export type CountPill = {
  key: string;
  // What the pill shows: an emoji (mood) or a time (Mensa call).
  text: string;
  isEmoji?: boolean;
  people: number;
  mine: boolean;
  accessibilityLabel: string;
};

// One row of equal pills that each show a choice with how many picked it today next to it, yours
// highlighted: campus mood (#283) and Mensa call (#285). Tapping picks; tapping yours again takes
// it back.
export function CountPills({ pills, onPress }: { pills: CountPill[]; onPress: (key: string) => void }) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      {pills.map((pill) => (
        <Pressable
          key={pill.key}
          onPress={() => {
            haptic("tap");
            onPress(pill.key);
          }}
          accessibilityRole="button"
          accessibilityState={{ selected: pill.mine }}
          accessibilityLabel={pill.accessibilityLabel}
          hitSlop={4}
          style={({ pressed }) => [
            styles.pill,
            {
              backgroundColor: pill.mine ? colors.accentSoft : colors.surfaceMuted,
              borderColor: pill.mine ? colors.primary : "transparent",
            },
            pressed && styles.pressed,
          ]}
        >
          {pill.isEmoji === true ? (
            <Text style={styles.emoji}>{pill.text}</Text>
          ) : (
            <AppText variant="bodyStrong" tone={pill.mine ? "primary" : "default"}>
              {pill.text}
            </AppText>
          )}
          {/* Next to the emoji, not under it (#300): one slim row. Nothing when nobody picked it. */}
          {pill.people > 0 && (
            <AppText variant="caption" tone={pill.mine ? "primary" : "muted"} style={styles.count}>
              {pill.people}
            </AppText>
          )}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 6 },
  // 40 pt tall, 48 pt to touch with the hitSlop.
  pill: {
    flex: 1,
    flexDirection: "row",
    gap: 3,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 40,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  emoji: { fontSize: 18, lineHeight: 24 },
  count: { fontWeight: "700", lineHeight: 16 },
  pressed: { opacity: 0.7 },
});
