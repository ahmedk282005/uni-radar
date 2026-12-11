import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { PillButton } from "@/components/ui/PillButton";
import { useStrings } from "@/lib/i18n/strings";

import { campusCountLabel, campusCountText, type CampusCount } from "./campus-count";
import { CountPills } from "./CountPills";
import { CAMPUS_MOODS, moodName, type CampusMood } from "./moods";
import { campusStrings } from "./strings";
import type { TodayCount } from "./today-counts";

type CampusCountCardProps = {
  // null until the first answer arrived.
  count: CampusCount | null;
  error: string | null;
  // Opens the campus map (#125); without it, no map button.
  onOpenMap?: () => void;
  // Campus mood (#283): today's counts (null until loaded) and what a tap on a mood does.
  mood?: { counts: TodayCount<CampusMood>[] | null; error: string | null; onPick: (mood: CampusMood) => void };
  // "🌅 Lena was here first today" (#284), only when you may know who it is.
  earlyBirdLine?: string | null;
};

// "CAMPUS RIGHT NOW · 37 Campus Radar users at TUHH" on the radar (#100): everyone at TUHH using the
// app, not just your friends, nobody named. No ⓘ since #300: the line says what it counts, and
// who is counted is asked once and set in Settings → Privacy. "Map" opens the same people as
// numbers per building (#125). The Mensa-call line went with Mensa call (#294). "I'm here" moved
// from this card to the radar's corner (ImHereCorner, #300): down here nobody found it.
export function CampusCountCard({
  count,
  error,
  onOpenMap,
  mood,
  earlyBirdLine,
}: CampusCountCardProps) {
  const s = useStrings(campusStrings);
  if (count === null && error === null) {
    // Before the first answer the radar shows its own spinner.
    return null;
  }

  const label = <AppText variant="label">{s.campusRightNow}</AppText>;
  const title =
    onOpenMap === undefined ? (
      label
    ) : (
      <View style={styles.titleRow}>
        <View style={styles.titleText}>{label}</View>
        {/* The pill's 44 pt touch area reaches into the card's padding, like the ⓘ. */}
        <View style={styles.tucked}>
          <PillButton
            title={s.map}
            icon={{ ios: "map", android: "map" }}
            onPress={onOpenMap}
            accessibilityLabel={s.openMap}
          />
        </View>
      </View>
    );

  if (count === null) {
    return (
      <Card>
        {title}
        <AppText variant="caption" style={styles.error}>
          {error}
        </AppText>
      </Card>
    );
  }

  const { amount, line } = campusCountText(count);
  return (
    <Card>
      {title}
      {/* One sentence for screen readers instead of two separate bits. The whole width, so the
          line doesn't wrap beside a button (#300). */}
      <View accessible accessibilityLabel={campusCountLabel(count)} style={styles.numberRow}>
        {amount !== null && (
          <AppText variant="title" tone="primary">
            {amount}
          </AppText>
        )}
        <AppText variant={amount === null ? "heading" : "caption"} tone={amount === null ? "default" : "muted"} style={styles.line}>
          {line}
        </AppText>
      </View>
      {(earlyBirdLine ?? null) !== null && (
        <AppText variant="caption" tone="default" style={styles.extraLine}>
          {earlyBirdLine}
        </AppText>
      )}
      {mood !== undefined && mood.counts !== null && <MoodRow counts={mood.counts} onPick={mood.onPick} />}
      {mood !== undefined && mood.error !== null && (
        <AppText variant="caption" tone="danger" style={styles.extraLine}>
          {mood.error}
        </AppText>
      )}
    </Card>
  );
}

// "TODAY'S MOOD ☕ 3 📚 1 😵 …": everyone's counts, yours highlighted (#283).
function MoodRow({ counts, onPick }: { counts: TodayCount<CampusMood>[]; onPick: (mood: CampusMood) => void }) {
  const s = useStrings(campusStrings);
  const pills = CAMPUS_MOODS.map((mood) => {
    const count = counts.find((c) => c.choice === mood);
    const people = count?.people ?? 0;
    const mine = count?.mine ?? false;
    return { key: mood, text: mood, isEmoji: true, people, mine, accessibilityLabel: s.moodLabel(moodName(mood), people, mine) };
  });
  return (
    <View style={styles.mood}>
      <AppText variant="caption" style={styles.moodTitle}>
        {s.todaysMood}
      </AppText>
      <CountPills pills={pills} onPress={(key) => onPick(key as CampusMood)} />
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  titleText: { flex: 1 },
  tucked: { marginVertical: -11 },
  numberRow: { flexDirection: "row", alignItems: "baseline", flexWrap: "wrap", columnGap: 8, marginTop: 4 },
  extraLine: { marginTop: 8 },
  mood: { marginTop: 14 },
  moodTitle: { marginBottom: 6 },
  line: { flexShrink: 1 },
  error: { marginTop: 6 },
});
