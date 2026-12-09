import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Card, Divider } from "@/components/ui/Card";

import { DishRating } from "./DishRating";
import { DietTag, mealDescription, type RatingProps } from "./MealCard";
import { MealDetails } from "./MealDetails";
import { formatPrice, mealTitle, smallPrint } from "./menu";
import { NO_RATING, type DishRating as Rating } from "./ratings";
import type { Meal } from "./types";

// The pasta and vegetable bars: cheap extras, so one compact list instead of a card each.
export function SidesCard({
  meals,
  ratings,
  canRate,
  onRate,
}: { meals: Meal[]; ratings: Map<string, Rating> } & Omit<RatingProps, "rating">) {
  return (
    <Card padded={false}>
      {meals.map((meal, index) => {
        const price = formatPrice(meal.studentPrice);
        return (
          <View key={meal.id}>
            {index > 0 && <Divider />}
            <View style={[styles.row, smallPrint(meal) !== null && styles.withDetails]}>
              <View accessible accessibilityLabel={mealDescription(meal)}>
                <View style={styles.top}>
                  <AppText variant="body" style={styles.name}>
                    {mealTitle(meal)}
                  </AppText>
                  {price !== null && <AppText variant="bodyStrong">{price}</AppText>}
                </View>
                <View style={styles.details}>
                  {meal.category !== "" && <AppText variant="caption">{meal.category}</AppText>}
                  <DietTag meal={meal} />
                </View>
              </View>
              <DishRating
                dishTitle={mealTitle(meal)}
                rating={ratings.get(mealTitle(meal)) ?? NO_RATING}
                canRate={canRate}
                onRate={(stars) => onRate(mealTitle(meal), stars)}
              />
              <MealDetails meal={meal} />
            </View>
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { padding: 16 },
  // Less padding at the bottom: the details button brings its own 44 pt of height.
  withDetails: { paddingBottom: 4 },
  top: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  name: { flex: 1 },
  details: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 4 },
});
