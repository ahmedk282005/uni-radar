import { Platform, Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { haptic } from "@/lib/haptics";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { MAX_STARS, overallRating, starsAfterTap, type DishRating as Rating } from "./ratings";
import { mensaStrings } from "./strings";

const STARS = Array.from({ length: MAX_STARS }, (_, index) => index + 1);

// iOS draws a filled star with SF Symbols. Material Symbols (Android, web) only come outlined
// in this app's icon font, so a filled star there is the ★ character instead: an outline and a
// filled star have to differ in shape, not only in colour.
export function StarIcon({ isFilled, size }: { isFilled: boolean; size: number }) {
  const { colors } = useTheme();
  const color = isFilled ? colors.primary : colors.textMuted;
  if (isFilled && Platform.OS !== "ios") {
    return (
      <AppText style={[styles.glyph, { color, fontSize: size * 1.15, lineHeight: size * 1.3 }]} accessible={false}>
        ★
      </AppText>
    );
  }
  return <Icon name={isFilled ? { ios: "star.fill", android: "star" } : { ios: "star", android: "star" }} size={size} color={color} />;
}

// "★ 4,2" in a dish's row (#294): one number per dish, today's and earlier days' stars together.
// Nothing before anyone rated it, so an unrated menu stays quiet. The row reads the full
// sentence to screen readers itself (ratingSentence), so this is only drawn.
export function RatingBadge({ rating }: { rating: Rating }) {
  const s = useStrings(mensaStrings);
  const overall = overallRating(rating);
  if (overall === null) {
    return null;
  }
  return (
    <View style={styles.badge} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <StarIcon isFilled size={14} />
      <AppText variant="caption" style={styles.badgeText}>
        {s.average(overall.average)}
      </AppText>
    </View>
  );
}

// "Rated 4.2 out of 5 by 12 people." or null, for screen readers and the details sheet.
export function ratingSentence(rating: Rating, s: (typeof mensaStrings)["en"]): string | null {
  const overall = overallRating(rating);
  return overall === null ? null : s.ratingLabel(s.average(overall.average), overall.count);
}

// Five stars to give your own, each its own 44 pt button. Tapping the stars you gave again takes
// your rating back. Only in a dish's details sheet, on the day it's served.
export function StarPicker({
  dishTitle,
  myStars,
  onRate,
}: {
  dishTitle: string;
  myStars: number | null;
  onRate: (stars: number) => void;
}) {
  const s = useStrings(mensaStrings);
  return (
    <View style={styles.stars} accessibilityRole="radiogroup" accessibilityLabel={`${s.howWasIt} ${dishTitle}`}>
      {STARS.map((stars) => {
        const isFilled = myStars !== null && stars <= myStars;
        const isMine = myStars === stars;
        return (
          <Pressable
            key={stars}
            onPress={() => {
              const next = starsAfterTap(myStars, stars);
              haptic(next === 0 ? "toggleOff" : "toggleOn");
              onRate(next);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: isMine }}
            accessibilityLabel={s.starLabel(stars)}
            accessibilityHint={isMine ? s.starHint : undefined}
            style={({ pressed }) => [styles.star, pressed && styles.pressed]}
          >
            <StarIcon isFilled={isFilled} size={32} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: "row", alignItems: "center", gap: 3 },
  badgeText: { fontWeight: "600" },
  stars: { flexDirection: "row", gap: 4 },
  star: { width: 48, minHeight: 48, alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.6 },
  glyph: { textAlign: "center" },
});
