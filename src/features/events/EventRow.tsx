import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { goingText, isHappeningNow, timeText, type CampusEvent, type Going } from "./events";
import { GoingButton } from "./GoingButton";
import { eventStrings } from "./strings";

type EventRowProps = {
  event: CampusEvent;
  going: Going;
  now: Date;
  onOpen: () => void;
  onToggleGoing: () => void;
};

// One event in the list: time, title, place, who's going and "I'm going". A tap anywhere else
// opens the details.
export function EventRow({ event, going, now, onOpen, onToggleGoing }: EventRowProps) {
  const { colors } = useTheme();
  const s = useStrings(eventStrings);
  const time = timeText(event, now, s);
  const who = goingText(going, s);
  const isNow = isHappeningNow(event, now);
  // One sentence for screen readers; the button stays its own element.
  const label = [event.title, time, event.location, who].filter((part) => part !== null).join(", ");

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={({ pressed }) => [styles.body, pressed && styles.pressed]}
      >
        <AppText variant="caption" tone={isNow ? "here" : "primary"} style={styles.time}>
          {time}
        </AppText>
        <AppText variant="heading" numberOfLines={2}>
          {event.title}
        </AppText>
        {event.location !== null && (
          <View style={styles.place}>
            <Icon name={{ ios: "mappin.and.ellipse", android: "location_on" }} size={14} color={colors.textMuted} />
            <AppText variant="caption" numberOfLines={1} style={styles.placeText}>
              {event.location}
            </AppText>
          </View>
        )}
      </Pressable>
      <View style={styles.footer}>
        <AppText variant="caption" tone={going.me || going.names.length > 0 ? "here" : "muted"} style={styles.who}>
          {who ?? ""}
        </AppText>
        <GoingButton title={event.title} isGoing={going.me} onPress={onToggleGoing} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  body: { gap: 2 },
  pressed: { opacity: 0.7 },
  time: { fontWeight: "700" },
  place: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  placeText: { flexShrink: 1 },
  footer: { flexDirection: "row", alignItems: "center", gap: 8 },
  who: { flex: 1, fontWeight: "600" },
});
