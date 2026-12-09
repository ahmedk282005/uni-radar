import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { currentTip, isLastTip, tipPosition, type TipId } from "./coach-tips";
import { guideStrings } from "./guide-strings";
import { useOnboarding } from "./OnboardingProvider";

type CoachTipProps = {
  // Which tip belongs at this spot on the screen: it only appears while it's the current one.
  id: TipId;
  // The tips whose targets are on screen right now (see currentTip).
  visible: ReadonlySet<TipId>;
  // Where the target sits above the bubble: on the left (most), in the middle (the radar
  // circle) or on the right ("+ New plan").
  pointTo?: "left" | "center" | "right";
};

// A hint bubble pointing up at the thing just above it. Rendered inline (not as an overlay), so
// it can never cover what it explains or end up in the wrong place on a different screen size.
export function CoachTip({ id, visible, pointTo = "left" }: CoachTipProps) {
  const { colors } = useTheme();
  const { tipsSeen, markTipSeen, skipTips } = useOnboarding();
  const s = useStrings(guideStrings);
  const common = useStrings(commonStrings);
  const tip = currentTip(tipsSeen, visible);
  if (tip === null || tip.id !== id) {
    return null;
  }
  const isLast = isLastTip(id);

  return (
    // A live region, so screen readers announce each new tip.
    <View accessibilityLiveRegion="polite" style={styles.wrap}>
      <View
        style={[styles.arrow, ARROW_PLACE[pointTo], { borderBottomColor: colors.primary }]}
      />
      <View style={[styles.bubble, { backgroundColor: colors.primary }]}>
        <AppText variant="caption" tone="onPrimary" style={styles.position}>
          {tipPosition(id)}
        </AppText>
        <AppText variant="body" tone="onPrimary">
          {tip.text}
        </AppText>
        <View style={styles.actions}>
          {!isLast && (
            <Pressable onPress={skipTips} accessibilityRole="button" style={styles.action} hitSlop={8}>
              <AppText variant="caption" tone="onPrimary" style={styles.skip}>
                {s.skipTips}
              </AppText>
            </Pressable>
          )}
          <Pressable
            onPress={() => markTipSeen(id)}
            accessibilityRole="button"
            style={[styles.action, styles.gotIt, { backgroundColor: colors.onPrimary }]}
          >
            <AppText variant="bodyStrong" tone="primary">
              {isLast ? common.done : common.gotIt}
            </AppText>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const ARROW = 9;

const styles = StyleSheet.create({
  // Pulled up into the screen's gap so the arrow sits right under its target.
  wrap: { marginTop: -8 },
  arrow: {
    width: 0,
    height: 0,
    borderLeftWidth: ARROW,
    borderRightWidth: ARROW,
    borderBottomWidth: ARROW,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },
  arrowLeft: { marginLeft: 28 },
  arrowCenter: { alignSelf: "center" },
  // Under the middle of a small header action like "+ New plan".
  arrowRight: { alignSelf: "flex-end", marginRight: 46 },
  bubble: { borderRadius: 16, padding: 16, gap: 8 },
  position: { opacity: 0.8 },
  actions: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", gap: 16, marginTop: 4 },
  action: { minHeight: 44, justifyContent: "center" },
  gotIt: { paddingHorizontal: 18, borderRadius: 22 },
  skip: { textDecorationLine: "underline" },
});

const ARROW_PLACE = { left: styles.arrowLeft, center: styles.arrowCenter, right: styles.arrowRight };
