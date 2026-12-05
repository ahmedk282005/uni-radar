import { ScrollView, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { useTheme } from "@/theme/ThemeProvider";

import { NotificationsAction } from "./NotificationsAction";
import { TourArt } from "./TourArt";
import type { ShownCard } from "./tours";

type TourPageProps = {
  card: ShownCard;
  // The width of one page of the swipeable row.
  width: number;
};

// One "What's new" card: picture, title, a sentence or two (or a few short points), and a button
// when the feature can be tried right here. Scrolls by itself on a small phone or with big text.
export function TourPage({ card, width }: TourPageProps) {
  const { colors } = useTheme();
  return (
    <ScrollView style={{ width }} contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
      <TourArt kind={card.art} />
      <AppText variant="title" style={styles.center} accessibilityRole="header">
        {card.title}
      </AppText>
      {card.text !== null && (
        <AppText variant="body" tone="muted" style={[styles.center, styles.text]}>
          {card.text}
        </AppText>
      )}
      {card.points.length > 0 && (
        <View style={styles.points}>
          {card.points.map((point) => (
            <View key={point.text} style={styles.point}>
              <View style={[styles.pointIcon, { backgroundColor: colors.accentSoft }]}>
                <Icon name={point.icon} size={22} color={colors.primary} />
              </View>
              <AppText variant="body" style={styles.pointText}>
                {point.text}
              </AppText>
            </View>
          ))}
        </View>
      )}
      {card.action === "turn-on-notifications" && <NotificationsAction />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 28, paddingVertical: 12, gap: 12 },
  center: { textAlign: "center" },
  text: { lineHeight: 24 },
  points: { alignSelf: "stretch", gap: 14, marginTop: 4 },
  point: { flexDirection: "row", alignItems: "center", gap: 14 },
  pointIcon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  pointText: { flex: 1 },
});
