import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";

import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { peekCampusPart, takeCampusPart, type CampusPart } from "@/features/events/campus-part";
import { EventsView } from "@/features/events/EventsView";
import { eventStrings } from "@/features/events/strings";
import { MensaView } from "@/features/mensa/MensaView";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

// The Campus tab (#217, owner's pick "Both"): the Mensa menu (#28, its own tab before) and what's
// on at TUHH (Events), switched at the top. It opens on the Mensa (owner, Dec 11). Five tabs is the most a tab bar holds, so campus
// features share this one. Study spaces (#222) were here too until the owner removed them (Dec 11).
export default function Campus() {
  const { colors } = useTheme();
  const s = useStrings(eventStrings);
  const [part, setPart] = useState<CampusPart>(() => peekCampusPart());

  // Back to the Mensa whenever the tab comes into view, unless the radar's events line just asked
  // for the events (it does so right before it opens this tab).
  useFocusEffect(
    useCallback(() => {
      setPart(takeCampusPart());
    }, []),
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* One switch, like the radar's (#300): the parts are places, not filters. */}
      <View style={styles.switcher}>
        <SegmentedControl
          options={[
            { value: "mensa", label: s.mensa },
            { value: "events", label: s.events },
          ]}
          value={part}
          onChange={setPart}
          accessibilityLabel={s.campusParts}
        />
      </View>
      <View style={styles.part}>
        {part === "mensa" ? <MensaView /> : <EventsView />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  switcher: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 8 },
  part: { flex: 1 },
});
