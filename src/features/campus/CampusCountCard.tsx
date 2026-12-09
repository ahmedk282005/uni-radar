import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { TitleWithInfo } from "@/components/ui/InfoButton";

import { CAMPUS_NUMBER_INFO, campusCountLabel, campusCountText, type CampusCount } from "./campus-count";

type CampusCountCardProps = {
  // null until the first answer arrived.
  count: CampusCount | null;
  error: string | null;
  // The picture on the "What's new" card: the same card, without an ⓘ to tap.
  decorative?: boolean;
};

// "CAMPUS RIGHT NOW · 37 Campus Radar users at TUHH" on the radar (#100): everyone at TUHH using the
// app, not just your friends, nobody named. What it counts is behind the ⓘ (#117).
export function CampusCountCard({ count, error, decorative = false }: CampusCountCardProps) {
  if (count === null && error === null) {
    // Before the first answer the radar shows its own spinner.
    return null;
  }

  const title = decorative ? (
    <AppText variant="label">Campus right now</AppText>
  ) : (
    <TitleWithInfo title="Campus right now" variant="label" tuck info={CAMPUS_NUMBER_INFO} />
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
  numberRow: { flexDirection: "row", alignItems: "baseline", flexWrap: "wrap", columnGap: 10, marginTop: 6 },
  line: { flexShrink: 1 },
  error: { marginTop: 6 },
});
