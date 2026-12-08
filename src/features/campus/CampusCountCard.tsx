import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";

import { campusCountLabel, campusCountText, type CampusCount } from "./campus-count";

type CampusCountCardProps = {
  // null until the first answer arrived.
  count: CampusCount | null;
  error: string | null;
};

// "CAMPUS RIGHT NOW · 37 Uni Radar users at TUHH" on the radar (#100): everyone at TUHH using the
// app, not just your friends, nobody named. Also drawn as the picture of its "What's new" card.
export function CampusCountCard({ count, error }: CampusCountCardProps) {
  if (count === null) {
    // Before the first answer the radar shows its own spinner; after a failed one, say so here.
    if (error === null) {
      return null;
    }
    return (
      <Card>
        <AppText variant="label">Campus right now</AppText>
        <AppText variant="caption" style={styles.footer}>
          {error}
        </AppText>
      </Card>
    );
  }

  const { amount, line } = campusCountText(count);
  return (
    <Card>
      {/* One sentence for screen readers instead of three separate bits. */}
      <View accessible accessibilityLabel={campusCountLabel(count)}>
        <AppText variant="label">Campus right now</AppText>
        <View style={styles.numberRow}>
          {amount !== null && (
            <AppText variant="hero" tone="primary">
              {amount}
            </AppText>
          )}
          <AppText variant={amount === null ? "heading" : "body"} tone={amount === null ? "default" : "muted"} style={styles.line}>
            {line}
          </AppText>
        </View>
      </View>
      <AppText variant="caption" style={styles.footer}>
        Nobody named · fewer than 5 shows as “a few”
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  numberRow: { flexDirection: "row", alignItems: "baseline", flexWrap: "wrap", columnGap: 10, marginTop: 6 },
  line: { flexShrink: 1 },
  footer: { marginTop: 6 },
});
