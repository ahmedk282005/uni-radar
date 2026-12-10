import { Pressable, StyleSheet, Text, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { TitleWithInfo } from "@/components/ui/InfoButton";
import { PillButton } from "@/components/ui/PillButton";
import { haptic } from "@/lib/haptics";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { campusCountLabel, campusNumberInfo, campusCountText, type CampusCount } from "./campus-count";
import type { FloatItem } from "./floats";
import { FloatingAvatars } from "./FloatingAvatars";
import { campusStrings } from "./strings";

// "I'm here" floats on the card (see floats.ts). Without them, no button and no floats.
export type CampusFloatsProps = {
  items: FloatItem[];
  // Your avatar while you may send (at uni, in Everyone); null hides the button.
  myAvatar: string | null;
  onTap: () => void;
};

type CampusCountCardProps = {
  // null until the first answer arrived.
  count: CampusCount | null;
  error: string | null;
  // The picture on the "What's new" card: the same card, without an ⓘ to tap.
  decorative?: boolean;
  // Opens the campus map (#125); without it, no map button.
  onOpenMap?: () => void;
  floats?: CampusFloatsProps;
};

// "CAMPUS RIGHT NOW · 37 Campus Radar users at TUHH" on the radar (#100): everyone at TUHH using the
// app, not just your friends, nobody named. What it counts is behind the ⓘ (#117). "Map" opens
// the same people as numbers per building (#125).
// At uni, an "I'm here" button sends your avatar floating up on everyone's radar; everybody's
// floats rise from the card's bottom edge.
export function CampusCountCard({ count, error, decorative = false, onOpenMap, floats }: CampusCountCardProps) {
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
    // Floats rise out of the card, over the radar, so it doesn't cut them off at its edge.
    <Card style={floats === undefined ? undefined : styles.floatsOut}>
      {title}
      {/* One sentence for screen readers instead of two separate bits. */}
      <View style={styles.bottomRow}>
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
        {floats !== undefined && floats.myAvatar !== null && (
          <ImHereButton avatar={floats.myAvatar} onPress={floats.onTap} />
        )}
      </View>
      {floats !== undefined && <FloatingAvatars floats={floats.items} />}
    </Card>
  );
}

// "🦊 I'm here": tap as often as you like. Every tap buzzes lightly, like a reaction.
function ImHereButton({ avatar, onPress }: { avatar: string; onPress: () => void }) {
  const s = useStrings(campusStrings);
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={() => {
        haptic("tap");
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={s.imHereLabel}
      style={({ pressed }) => [styles.imHere, { backgroundColor: colors.accentSoft }, pressed && styles.pressed]}
    >
      <Text style={styles.imHereAvatar}>{avatar}</Text>
      <AppText variant="body" tone="primary" style={styles.imHereText}>
        {s.imHere}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  titleText: { flex: 1 },
  tucked: { marginVertical: -11 },
  bottomRow: { flexDirection: "row", alignItems: "flex-end", gap: 12, marginTop: 6 },
  numberRow: { flex: 1, flexDirection: "row", alignItems: "baseline", flexWrap: "wrap", columnGap: 10 },
  imHere: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    paddingLeft: 12,
    paddingRight: 16,
    borderRadius: 22,
  },
  imHereAvatar: { fontSize: 22, lineHeight: 28 },
  imHereText: { fontWeight: "700" },
  pressed: { opacity: 0.7, transform: [{ scale: 0.96 }] },
  floatsOut: { overflow: "visible" },
  line: { flexShrink: 1 },
  error: { marginTop: 6 },
});
