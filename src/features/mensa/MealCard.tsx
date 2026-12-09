import { StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { useTheme } from "@/theme/ThemeProvider";

import { DishRating } from "./DishRating";
import { MealDetails } from "./MealDetails";
import { dietLabel, dietOf, formatPrice, mealTitle, smallPrint } from "./menu";
import type { DishRating as Rating } from "./ratings";
import type { Meal } from "./types";

// Everyone's stars for a dish and how to give your own (#245).
export type RatingProps = {
  rating: Rating;
  canRate: boolean;
  onRate: (dish: string, stars: number) => void;
};

// One main dish: where it's served, its name, the student price and the diet first (that's
// what decides), then what people thought of it, then every other label and code, folded away,
// for anyone with an allergy.
export function MealCard({ meal, rating, canRate, onRate }: { meal: Meal } & RatingProps) {
  const { colors } = useTheme();
  const price = formatPrice(meal.studentPrice);

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
        smallPrint(meal) !== null && styles.withDetails,
      ]}
    >
      {/* Read as one sentence; the details button below stays its own element. */}
      <View accessible accessibilityLabel={mealDescription(meal)}>
        {meal.category !== "" && (
          <AppText variant="label" tone="primary">
            {meal.category}
          </AppText>
        )}
        <AppText variant="heading" style={styles.name}>
          {mealTitle(meal)}
        </AppText>
        <View style={styles.row}>
          {price !== null && <AppText variant="bodyStrong">{price}</AppText>}
          <DietTag meal={meal} />
        </View>
      </View>
      <DishRating
        dishTitle={mealTitle(meal)}
        rating={rating}
        canRate={canRate}
        onRate={(stars) => onRate(mealTitle(meal), stars)}
      />
      <MealDetails meal={meal} />
    </View>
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
    <View style={[styles.tag, { backgroundColor: colors.accentSoft }]}>
      <Icon name={{ ios: "leaf.fill", android: "eco" }} size={14} color={colors.primary} />
      <AppText variant="caption" tone="primary" style={styles.tagText}>
        {dietLabel(diet)}
      </AppText>
    </View>
  );
}

// What a screen reader says for a dish: "Pottkieker: Blumenkohl Korma, Reis, 2,20 €, vegan."
// The allergen details have their own button, so they aren't read with every dish.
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
  card: { padding: 16, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth },
  // Less padding at the bottom: the details button brings its own 44 pt of height.
  withDetails: { paddingBottom: 4 },
  name: { marginTop: 4 },
  row: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 10, marginTop: 8 },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingLeft: 8,
    paddingRight: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  tagText: { fontWeight: "700" },
});
