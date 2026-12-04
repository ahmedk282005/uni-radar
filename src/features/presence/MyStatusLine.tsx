import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/ThemeProvider";

import { getDisplayStatus, getStatusLabel, visibleNote } from "./status-display";
import type { Member } from "./types";

// "You: at uni since 09:12" — one tap opens the status sheet.
export function MyStatusLine({ me, now, onPress }: { me: Member; now: Date; onPress: () => void }) {
  const { colors } = useTheme();
  const status = getDisplayStatus(me, now);
  const dot = { at_uni: colors.here, not_at_uni: colors.border, hidden: colors.hidden, unknown: colors.unknown }[status];
  const label = status === "hidden" ? "Ghost mode: nobody sees you" : getStatusLabel(me, now);
  const note = visibleNote(me, now);

  return (
    <Pressable
      onPress={() => {
        haptic("tap");
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={`Your status: ${label}. Change`}
      style={({ pressed }) => [
        styles.line,
        { backgroundColor: colors.surface, borderColor: colors.border },
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.dot, { backgroundColor: dot }]} />
      <View style={styles.text}>
        <AppText variant="body" numberOfLines={1}>
          <AppText variant="bodyStrong">You: </AppText>
          {label.charAt(0).toLowerCase() + label.slice(1)}
        </AppText>
        <AppText variant="caption" numberOfLines={1}>
          {note !== null ? `“${note}”` : status === "at_uni" ? "Add a note for your friends" : "Tap to change"}
        </AppText>
      </View>
      <Icon name={{ ios: "chevron.down", android: "expand_more" }} size={20} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  line: {
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pressed: { opacity: 0.75 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  text: { flex: 1 },
});
