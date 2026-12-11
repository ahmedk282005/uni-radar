import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";

import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { readCampusPart, rememberCampusPart, type CampusPart } from "@/features/events/campus-part";
import { EventsView } from "@/features/events/EventsView";
import { eventStrings } from "@/features/events/strings";
import { MensaView } from "@/features/mensa/MensaView";
import { studySpacesStrings } from "@/features/study-spaces/strings";
import { StudySpacesView } from "@/features/study-spaces/StudySpacesView";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

// The Campus tab (#217, owner's pick "Both"): what's on at TUHH (Events) and the Mensa menu
// (#28, its own tab before), plus Study spaces (#222), switched with chips. Five tabs is the most a tab bar holds, so
// campus features share this one.
export default function Campus() {
  const { colors } = useTheme();
  const s = useStrings(eventStrings);
  const study = useStrings(studySpacesStrings);
  const [part, setPart] = useState<CampusPart>(() => readCampusPart());

  // Read again whenever the tab comes into view: the radar's events line saves "events" before
  // it opens this tab, so it lands on the events even if the tab was left on the Mensa.
  useFocusEffect(
    useCallback(() => {
      setPart(readCampusPart());
    }, []),
  );

  function show(next: CampusPart) {
    rememberCampusPart(next);
    setPart(next);
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* One switch, like the radar's (#300): the parts are places, not filters. */}
      <View style={styles.switcher}>
        <SegmentedControl
          options={[
            { value: "events", label: s.events },
            { value: "mensa", label: s.mensa },
            { value: "study", label: study.title },
          ]}
          value={part}
          onChange={show}
          accessibilityLabel={s.campusParts}
        />
      </View>
      <View style={styles.part}>
        {part === "events" ? <EventsView /> : part === "mensa" ? <MensaView /> : <StudySpacesView />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  switcher: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 8 },
  part: { flex: 1 },
});
