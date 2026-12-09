import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { haptic } from "@/lib/haptics";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { friendsGoingToday, timeText } from "./events";
import { eventStrings } from "./strings";
import type { EventsToday } from "./use-friends-going-today";

type FriendsGoingCardProps = {
  today: EventsToday | null;
  onOpen: () => void;
};

// The radar's one line about events (#217): "Lena and Jonas are going to Uni-Quiz", only when some
// of your people are going to something today. A tap opens Campus → Events.
export function FriendsGoingCard({ today, onOpen }: FriendsGoingCardProps) {
  const { colors } = useTheme();
  const s = useStrings(eventStrings);
  if (today === null) {
    return null;
  }
  const line = friendsGoingToday(today.events, today.going, today.checkedAt, s);
  if (line === null) {
    return null;
  }
  const details = [timeText(line.event, today.checkedAt, s), line.event.location].filter((part) => part !== null);

  return (
    <Pressable
      onPress={() => {
        haptic("tap");
        onOpen();
      }}
      accessibilityRole="button"
      accessibilityLabel={line.label}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.icon, { backgroundColor: colors.hereSoft }]}>
        <Icon name={{ ios: "party.popper", android: "celebration" }} size={20} color={colors.here} />
      </View>
      <View style={styles.text}>
        <AppText variant="bodyStrong" numberOfLines={2}>
          {line.text}
        </AppText>
        <AppText variant="caption" numberOfLines={1}>
          {details.join(" · ")}
        </AppText>
      </View>
      <Icon name={{ ios: "chevron.right", android: "chevron_right" }} size={16} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  pressed: { opacity: 0.7 },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  text: { flex: 1, gap: 2 },
});
