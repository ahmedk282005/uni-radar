import { Linking, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { useStrings } from "@/lib/i18n/strings";

import { dayLabel, goingText, timeText, type CampusEvent, type Going } from "./events";
import { eventStrings } from "./strings";

type EventSheetProps = {
  isOpen: boolean;
  // Stays set while the sheet slides away, so its content doesn't vanish mid-way.
  event: CampusEvent | null;
  going: Going;
  now: Date;
  onClose: () => void;
  onToggleGoing: () => void;
};

// The whole event: when, where, which calendar, who's going, the calendar's text and a link to
// its page.
export function EventSheet({ isOpen, event, going, now, onClose, onToggleGoing }: EventSheetProps) {
  const s = useStrings(eventStrings);
  if (event === null) {
    return null;
  }
  const who = goingText(going, s);
  const url = event.url;
  const when = `${dayLabel(event.startsAt < now ? now : event.startsAt, now, s)} · ${timeText(event, now, s)}`;

  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={event.title}>
      <View style={styles.facts}>
        <Fact label={s.when} value={when} />
        {event.location !== null && <Fact label={s.where} value={event.location} />}
        <Fact label={s.from} value={s.sourceName(event.source)} />
        {who !== null && (
          <AppText variant="bodyStrong" tone="here">
            {who}
          </AppText>
        )}
      </View>
      {event.description !== null && (
        <AppText variant="body" style={styles.description}>
          {event.description}
        </AppText>
      )}
      <View style={styles.buttons}>
        <Button
          title={going.me ? s.notGoingAnyMore : s.imGoing}
          variant={going.me ? "secondary" : "primary"}
          onPress={onToggleGoing}
          accessibilityLabel={going.me ? s.goingSelectedLabel(event.title) : s.goingLabel(event.title)}
        />
        {/* Who learns it, said where you decide (#300; it used to be behind an ⓘ on the list). */}
        <AppText variant="caption" style={styles.whoSees}>
          {s.whoSeesGoing}
        </AppText>
        {url !== null && (
          <Button title={s.openLink} variant="plain" onPress={() => Linking.openURL(url).catch(() => {})} />
        )}
      </View>
    </Sheet>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`}>
      <AppText variant="label">{label}</AppText>
      <AppText variant="body">{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  facts: { gap: 12 },
  description: { marginTop: 16 },
  buttons: { gap: 8, marginTop: 20 },
  whoSees: { textAlign: "center" },
});
