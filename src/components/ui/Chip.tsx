import { Pressable, StyleSheet, View } from "react-native";

import { haptic } from "@/lib/haptics";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { AppText } from "./AppText";

type ChipProps = {
  label: string;
  onPress: () => void;
  isSelected?: boolean;
  // A small number badge, e.g. how many of a group are at uni.
  count?: number;
};

// A pill-shaped choice: filters on the radar, quick picks in sheets.
export function Chip({ label, onPress, isSelected = false, count }: ChipProps) {
  const { colors } = useTheme();
  const common = useStrings(commonStrings);
  const background = isSelected ? colors.primary : colors.surface;
  const textColor = isSelected ? colors.onPrimary : colors.text;

  return (
    <Pressable
      onPress={() => {
        haptic("tap");
        onPress();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      accessibilityLabel={count === undefined ? label : common.countAtUni(label, count)}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: background, borderColor: isSelected ? colors.primary : colors.border },
        pressed && styles.pressed,
      ]}
    >
      <AppText variant="bodyStrong" style={[styles.label, { color: textColor }]} numberOfLines={1}>
        {label}
      </AppText>
      {count !== undefined && (
        <View
          style={[
            styles.badge,
            { backgroundColor: isSelected ? colors.onPrimary : count > 0 ? colors.hereSoft : colors.surfaceMuted },
          ]}
        >
          <AppText
            variant="caption"
            style={[
              styles.badgeText,
              { color: isSelected ? colors.primary : count > 0 ? colors.here : colors.textMuted },
            ]}
          >
            {count}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  label: { fontSize: 15, maxWidth: 180 },
  pressed: { opacity: 0.75 },
  badge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { fontSize: 12, lineHeight: 16, fontWeight: "800" },
});
