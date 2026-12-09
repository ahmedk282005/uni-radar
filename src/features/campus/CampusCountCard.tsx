import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { TitleWithInfo } from "@/components/ui/InfoButton";
import { PillButton } from "@/components/ui/PillButton";
import { useStrings } from "@/lib/i18n/strings";

import { campusCountLabel, campusNumberInfo, campusCountText, type CampusCount } from "./campus-count";
import { campusStrings } from "./strings";

type CampusCountCardProps = {
  // null until the first answer arrived.
  count: CampusCount | null;
  error: string | null;
  // The picture on the "What's new" card: the same card, without an ⓘ to tap.
  decorative?: boolean;
  // Opens the campus map (#125); without it, no map button.
  onOpenMap?: () => void;
};

// "CAMPUS RIGHT NOW · 37 Campus Radar users at TUHH" on the radar (#100): everyone at TUHH using the
// app, not just your friends, nobody named. What it counts is behind the ⓘ (#117). "Map" opens
// the same people as numbers per building (#125).
export function CampusCountCard({ count, error, decorative = false, onOpenMap }: CampusCountCardProps) {
  const s = useStrings(campusStrings);
  if (count === null && error === null) {
    // Before the first answer the radar shows its own spinner.
    return null;
  }

  const label = decorative ? (
    <AppText variant="label">{s.campusRightNow}</AppText>
  ) : (
    <TitleWithInfo title={s.campusRightNow} variant="label" tuck info={campusNumberInfo()} />
  );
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
      {/* One sentence for screen readers instead of two separate bits. */}
      <View accessible accessibilityLabel={campusCountLabel(count)} style={styles.numberRow}>
        {amount !== null && (
          <AppText variant="hero" tone="primary">
            {amount}
          </AppText>
        )}
        <AppText variant={amount === null ? "heading" : "body"} tone={amount === null ? "default" : "muted"} style={styles.line}>
          {line}
        </AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  titleText: { flex: 1 },
  tucked: { marginVertical: -11 },
  numberRow: { flexDirection: "row", alignItems: "baseline", flexWrap: "wrap", columnGap: 10, marginTop: 6 },
  line: { flexShrink: 1 },
  error: { marginTop: 6 },
});
