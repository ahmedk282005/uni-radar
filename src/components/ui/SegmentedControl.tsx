import { Pressable, StyleSheet, View } from "react-native";

import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/ThemeProvider";

import { AppText } from "./AppText";

type SegmentedControlProps<T extends string> = {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  // Read out before the options, e.g. "Show".
  accessibilityLabel: string;
  // On the radar's teal hero: a see-through track, white text, the selected part white.
  onHero?: boolean;
};

// One row of two to four equal choices, the selected one raised (like iOS's segmented control and
// the switch at the top of Find My or Instagram's feed). For switching what one screen shows; a
// row of chips with counts and a second row under it was too much to take in (#300).
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
  onHero = false,
}: SegmentedControlProps<T>) {
  const { colors } = useTheme();
  const look = onHero
    ? { track: colors.heroTrack, raised: colors.onHero, shadow: colors.heroShadow, selected: colors.hero, other: colors.onHero }
    : { track: colors.surfaceMuted, raised: colors.raised, shadow: colors.text, selected: colors.text, other: colors.textMuted };
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      style={[styles.track, { backgroundColor: look.track }]}
    >
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => {
              if (isSelected) return;
              haptic("tap");
              onChange(option.value);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={option.label}
            style={({ pressed }) => [
              styles.segment,
              isSelected && [styles.selected, { backgroundColor: look.raised, shadowColor: look.shadow }],
              pressed && !isSelected && styles.pressed,
            ]}
          >
            <AppText
              variant="bodyStrong"
              numberOfLines={1}
              style={[styles.label, { color: isSelected ? look.selected : look.other }]}
            >
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  // 44 pt in all: 36 pt segments inside 4 pt of track.
  track: { flexDirection: "row", borderRadius: 12, padding: 4, gap: 4 },
  segment: { flex: 1, minHeight: 36, borderRadius: 9, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
  selected: {
    shadowOpacity: 0.12,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  pressed: { opacity: 0.6 },
  label: { fontSize: 14 },
});
