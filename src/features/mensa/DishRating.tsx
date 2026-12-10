import { Platform, Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { haptic } from "@/lib/haptics";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { asLastTime, MAX_STARS, starsAfterTap, type DishRating as Rating } from "./ratings";
import { mensaStrings } from "./strings";

const STARS = Array.from({ length: MAX_STARS }, (_, index) => index + 1);

type DishRatingProps = {
  dishTitle: string;
  rating: Rating;
  // Today's dishes only: you can't have eaten tomorrow's yet.
  canRate: boolean;
  onRate: (stars: number) => void;
};

// Under a dish (#245): what everyone thought ("★ 4.3 · 7 ratings", or last time's average when
// nobody has rated it today), and on today's menu five stars to give your own.
export function DishRating({ dishTitle, rating, canRate, onRate }: DishRatingProps) {
  const s = useStrings(mensaStrings);
  // A later day's dish can't be rated yet; what people said today is "last time" for it.
  const summary = ratingSummary(canRate ? rating : asLastTime(rating), s);
  if (summary === null && !canRate) {
    return null;
  }
  return (
    <View style={styles.wrapper}>
      {summary !== null ? (
        <View style={styles.summary} accessible accessibilityLabel={summary.label}>
          <SmallStar />
          <AppText variant="caption" tone="muted">
            {summary.text}
          </AppText>
        </View>
      ) : (
        <AppText variant="caption" tone="muted">
          {s.noRatingsYet}
        </AppText>
      )}
      {canRate && <StarPicker dishTitle={dishTitle} myStars={rating.myStars} onRate={onRate} />}
    </View>
  );
}

// A filled star in front of the average.
function SmallStar() {
  return <StarIcon isFilled size={14} />;
}

// iOS draws a filled star with SF Symbols. Material Symbols (Android, web) only come outlined
// in this app's icon font, so a filled star there is the ★ character instead: an outline and a
// filled star have to differ in shape, not only in colour.
function StarIcon({ isFilled, size }: { isFilled: boolean; size: number }) {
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

type MensaStrings = (typeof mensaStrings)["en"];

// Today's average if anyone rated the dish today, else last time's; null when there's neither.
function ratingSummary(rating: Rating, s: MensaStrings): { text: string; label: string } | null {
  if (rating.todayAverage !== null && rating.todayCount > 0) {
    const average = s.average(rating.todayAverage);
    const earlier =
      rating.earlierAverage !== null && rating.earlierCount > 0
        ? ` · ${s.lastTime(s.average(rating.earlierAverage), rating.earlierCount)}`
        : "";
    return {
      text: `${average} · ${s.ratings(rating.todayCount)}${earlier}`,
      label: s.ratingLabel(average, rating.todayCount),
    };
  }
  if (rating.earlierAverage !== null && rating.earlierCount > 0) {
    const average = s.average(rating.earlierAverage);
    return { text: s.lastTime(average, rating.earlierCount), label: s.lastTimeLabel(average, rating.earlierCount) };
  }
  return null;
}

// "How was it?" and five stars, each its own 44 pt button. Tapping the stars you gave again
// takes your rating back.
function StarPicker({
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
    <View style={styles.picker}>
      <AppText variant="caption" tone="primary" style={styles.question}>
        {s.howWasIt}
      </AppText>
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
              <StarIcon isFilled={isFilled} size={26} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginTop: 8, gap: 2 },
  summary: { flexDirection: "row", alignItems: "center", gap: 4 },
  picker: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", columnGap: 8 },
  question: { fontWeight: "700" },
  stars: { flexDirection: "row" },
  star: { width: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.6 },
  glyph: { textAlign: "center" },
});
