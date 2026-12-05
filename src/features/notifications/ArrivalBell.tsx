import { ActivityIndicator, Pressable, StyleSheet } from "react-native";

import { Icon } from "@/components/Icon";
import { useTheme } from "@/theme/ThemeProvider";

import { bellLabel, type BellState } from "./arrival-alerts";

type ArrivalBellProps = {
  name: string;
  state: BellState;
  isBusy: boolean;
  onPress: () => void;
};

const ICONS = {
  on: { ios: "bell.fill", android: "notifications_active" },
  off: { ios: "bell", android: "notifications" },
  "not-allowed": { ios: "bell.slash", android: "notifications_off" },
} as const;

// The bell next to a friend on a group page (#25): filled = you hear when they arrive.
export function ArrivalBell({ name, state, isBusy, onPress }: ArrivalBellProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={isBusy}
      accessibilityRole="button"
      accessibilityLabel={bellLabel(state, name)}
      accessibilityState={{ checked: state === "on", busy: isBusy }}
      hitSlop={4}
      style={({ pressed }) => [styles.bell, pressed && styles.pressed, state === "not-allowed" && styles.faded]}
    >
      {isBusy ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <Icon name={ICONS[state]} size={24} color={state === "on" ? colors.primary : colors.textMuted} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bell: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.5 },
  faded: { opacity: 0.45 },
});
