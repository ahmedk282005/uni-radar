import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { haptic } from "@/lib/haptics";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { eventStrings } from "./strings";

type GoingButtonProps = {
  title: string;
  isGoing: boolean;
  onPress: () => void;
};

// "I'm going" on an event (#217): a small pill that turns solid with a tick once you're going.
// Its touch area is 44 pt tall even though the pill looks smaller.
export function GoingButton({ title, isGoing, onPress }: GoingButtonProps) {
  const { colors } = useTheme();
  const s = useStrings(eventStrings);
  return (
    <Pressable
      onPress={() => {
        haptic(isGoing ? "toggleOff" : "toggleOn");
        onPress();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected: isGoing }}
      accessibilityLabel={isGoing ? s.goingSelectedLabel(title) : s.goingLabel(title)}
      hitSlop={{ left: 8, right: 8 }}
      style={({ pressed }) => [styles.touch, pressed && styles.pressed]}
    >
      <View style={[styles.pill, { backgroundColor: isGoing ? colors.primary : colors.accentSoft }]}>
        {isGoing && <Icon name={{ ios: "checkmark", android: "check" }} size={16} color={colors.onPrimary} />}
        <AppText variant="caption" tone={isGoing ? "onPrimary" : "primary"} style={styles.text}>
          {isGoing ? s.going : s.imGoing}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  touch: { minHeight: 44, justifyContent: "center" },
  pressed: { opacity: 0.7 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  text: { fontWeight: "700" },
});
