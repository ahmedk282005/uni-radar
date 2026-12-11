import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { Card, Divider } from "@/components/ui/Card";
import { haptic } from "@/lib/haptics";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { ratingSentence, RatingBadge } from "./DishRating";
import { dietLabel, dietOf, formatPrice, mealTitle } from "./menu";
import { NO_RATING, type DishRating as Rating } from "./ratings";
import { mensaStrings } from "./strings";
import type { Meal } from "./types";

type DishListProps = {
  meals: Meal[];
  ratings: Map<string, Rating>;
  // The pasta and vegetable bars: cheap extras, so a smaller name.
  isSides?: boolean;
  onOpen: (meal: Meal) => void;
};

// The day's dishes as one calm list (#294), the way good menu apps show them: where it's served,
// the name, the price on the right, and one small line with the diet and a single rating.
// Everything else (allergens, codes, your own stars) is one tap away in the dish's sheet.
export function DishList({ meals, ratings, isSides = false, onOpen }: DishListProps) {
  return (
    <Card padded={false}>
      {meals.map((meal, index) => (
        <View key={meal.id}>
          {index > 0 && <Divider />}
          <DishRow
            meal={meal}
            rating={ratings.get(mealTitle(meal)) ?? NO_RATING}
            isSide={isSides}
            onPress={() => onOpen(meal)}
          />
        </View>
      ))}
    </Card>
  );
}

function DishRow({
  meal,
  rating,
  isSide,
  onPress,
}: {
  meal: Meal;
  rating: Rating;
  isSide: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const s = useStrings(mensaStrings);
  const price = formatPrice(meal.studentPrice);
  const sentence = ratingSentence(rating, s);
  const hasMeta = dietOf(meal) !== null || sentence !== null;

  return (
    <Pressable
      onPress={() => {
        haptic("tap");
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={[mealDescription(meal), sentence].filter(Boolean).join(" ")}
      accessibilityHint={s.dishHint}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceMuted }]}
    >
      <View style={styles.text}>
        {meal.category !== "" && (
          <AppText variant="caption" style={styles.category}>
            {meal.category}
          </AppText>
        )}
        <AppText variant={isSide ? "body" : "heading"}>{mealTitle(meal)}</AppText>
        {hasMeta && (
          <View style={styles.meta}>
            <DietTag meal={meal} />
            <RatingBadge rating={rating} />
          </View>
        )}
      </View>
      <View style={styles.end}>
        {price !== null && <AppText variant="bodyStrong">{price}</AppText>}
        <Icon name={{ ios: "chevron.right", android: "chevron_right" }} size={16} color={colors.textMuted} />
      </View>
    </Pressable>
  );
}

// "Vegan" / "Vegetarian" with a leaf, or nothing.
export function DietTag({ meal }: { meal: Meal }) {
  const { colors } = useTheme();
  const diet = dietOf(meal);
  if (diet === null) {
    return null;
  }
  return (
    <View style={[styles.tag, { backgroundColor: colors.hereSoft }]}>
      <Icon name={{ ios: "leaf.fill", android: "eco" }} size={13} color={colors.here} />
      <AppText variant="caption" tone="here" style={styles.tagText}>
        {dietLabel(diet)}
      </AppText>
    </View>
  );
}

// What a screen reader says for a dish: "Pottkieker: Blumenkohl Korma, Reis, 2,20 €, vegan."
export function mealDescription(meal: Meal): string {
  const diet = dietOf(meal);
  const parts = [
    meal.category === "" ? mealTitle(meal) : `${meal.category}: ${mealTitle(meal)}`,
    formatPrice(meal.studentPrice),
    diet === null ? null : dietLabel(diet).toLowerCase(),
  ];
  return `${parts.filter(Boolean).join(", ")}.`;
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 14, minHeight: 56 },
  text: { flex: 1, gap: 2 },
  category: { fontSize: 13 },
  meta: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 10, marginTop: 6 },
  end: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", paddingTop: 2 },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingLeft: 6,
    paddingRight: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  tagText: { fontSize: 13, fontWeight: "700" },
});
