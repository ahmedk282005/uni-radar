import type { SymbolViewProps } from "expo-symbols";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/ThemeProvider";

import { AppText } from "./AppText";

type PillButtonProps = {
  title: string;
  onPress: () => void;
  icon?: SymbolViewProps["name"];
  accessibilityLabel?: string;
};

// A small tinted pill for an action in a section heading, like "+ Add a friend" (same look as
// "+ New plan"). The touch area is 44 pt tall even though the pill looks smaller.
export function PillButton({ title, onPress, icon = { ios: "plus", android: "add" }, accessibilityLabel }: PillButtonProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={() => {
        haptic("tap");
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
    >
      <View style={[styles.pill, { backgroundColor: colors.accentSoft }]}>
        <Icon name={icon} size={18} color={colors.primary} />
        <AppText variant="caption" tone="primary" style={styles.text}>
          {title}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  action: { minHeight: 44, justifyContent: "center" },
  pressed: { opacity: 0.7 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingLeft: 10,
    paddingRight: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  text: { fontWeight: "700" },
});
