import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { haptic } from "@/lib/haptics";
import { currentLanguage, useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { campusStrings } from "./strings";
import { formatCount, goalPassed, tapGoal } from "./tap-counter";

// How long a passed goal is celebrated.
const CELEBRATE_MS = 4000;

// The tap counter at the radar's top-right, where the floats rise to (owner, Dec 11), white on the
// radar's teal panel: "12,345 taps", a bar filling towards the next goal and the goal itself
// ("goals that get bigger"). Passing a goal while you watch gets a 🎉 and a buzz for a few seconds.
export function TapMeter({ total }: { total: number }) {
  const s = useStrings(campusStrings);
  const { colors } = useTheme();
  const language = currentLanguage();
  const goal = tapGoal(total);
  const [celebrating, setCelebrating] = useState<number | null>(null);
  const seenTotal = useRef(total);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const passed = goalPassed(seenTotal.current, total);
    seenTotal.current = total;
    if (passed === null) {
      return;
    }
    haptic("success");
    setCelebrating(passed);
    if (timer.current !== null) {
      clearTimeout(timer.current);
    }
    timer.current = setTimeout(() => setCelebrating(null), CELEBRATE_MS);
  }, [total]);

  useEffect(
    () => () => {
      if (timer.current !== null) {
        clearTimeout(timer.current);
      }
    },
    [],
  );

  const shown = formatCount(total, language);
  const next = formatCount(goal.next, language);
  return (
    <View accessible accessibilityLabel={s.tapCountLabel(shown, next)} style={styles.meter}>
      <AppText variant="caption" tone="onHero" style={styles.count} numberOfLines={1}>
        {s.tapCount(total, shown)}
      </AppText>
      <View style={[styles.track, { backgroundColor: colors.heroTrack }]}>
        <View
          style={[styles.fill, { backgroundColor: colors.onHero, width: `${Math.round(goal.progress * 100)}%` }]}
        />
      </View>
      <AppText
        variant="caption"
        tone={celebrating === null ? "onHeroMuted" : "onHero"}
        style={[styles.goal, celebrating !== null && styles.goalReached]}
        numberOfLines={1}
        accessibilityLiveRegion="polite"
      >
        {celebrating === null ? s.tapGoal(next) : s.tapGoalReached(formatCount(celebrating, language))}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  meter: { alignItems: "flex-end", width: 96 },
  count: { fontWeight: "700", fontVariant: ["tabular-nums"] },
  track: { width: 80, height: 5, borderRadius: 3, overflow: "hidden", marginTop: 4 },
  fill: { height: 5, borderRadius: 3 },
  goal: { fontSize: 11, lineHeight: 14, marginTop: 3, fontVariant: ["tabular-nums"] },
  goalReached: { fontWeight: "700" },
});
