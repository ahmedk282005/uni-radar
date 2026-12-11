import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Divider } from "@/components/ui/Card";
import { Sheet } from "@/components/ui/Sheet";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";

import { DietTag } from "./DishList";
import { ratingSentence, StarIcon, StarPicker } from "./DishRating";
import { dietOf, formatPrice, mealTitle, smallPrint } from "./menu";
import { overallRating, type DishRating as Rating } from "./ratings";
import { mensaStrings } from "./strings";
import type { Meal } from "./types";

type DishSheetProps = {
  meal: Meal | null;
  rating: Rating;
  // Today's dishes only: you can't have eaten tomorrow's yet.
  canRate: boolean;
  onRate: (dish: string, stars: number) => void;
  saveError: string | null;
  onClose: () => void;
};

// Everything about one dish, opened from its row (#294): price and diet, what people thought of
// it, your own stars (on the day), then the allergens and codes. On the menu itself these made
// every dish four lines taller; here they're one tap away for whoever needs them.
export function DishSheet({ meal, rating, canRate, onRate, saveError, onClose }: DishSheetProps) {
  const s = useStrings(mensaStrings);
  const common = useStrings(commonStrings);
  if (meal === null) {
    return null;
  }
  const title = mealTitle(meal);
  const price = formatPrice(meal.studentPrice);
  const overall = overallRating(rating);
  const details = smallPrint(meal);

  return (
    <Sheet isOpen onClose={onClose} title={title} subtitle={meal.category !== "" ? meal.category : undefined}>
      {(price !== null || dietOf(meal) !== null) && (
        <View style={styles.row}>
          {price !== null && <AppText variant="heading">{price}</AppText>}
          <DietTag meal={meal} />
        </View>
      )}

      <Divider inset={0} />

      <View style={styles.section}>
        <View style={styles.row} accessible accessibilityLabel={ratingSentence(rating, s) ?? s.noRatingsYet}>
          {overall !== null ? (
            <>
              <StarIcon isFilled size={20} />
              <AppText variant="heading">{s.average(overall.average)}</AppText>
              <AppText variant="caption">{s.ratings(overall.count)}</AppText>
            </>
          ) : (
            <AppText variant="caption">{s.noRatingsYet}</AppText>
          )}
        </View>
        {canRate ? (
          <View style={styles.rate}>
            <AppText variant="bodyStrong">{s.howWasIt}</AppText>
            <StarPicker dishTitle={title} myStars={rating.myStars} onRate={(stars) => onRate(title, stars)} />
          </View>
        ) : (
          <AppText variant="caption">{s.rateOnTheDay}</AppText>
        )}
        {saveError !== null && (
          <AppText variant="caption" tone="danger">
            {saveError}
          </AppText>
        )}
      </View>

      {details !== null && (
        <>
          <Divider inset={0} />
          <View style={styles.section}>
            <AppText variant="label" accessibilityRole="header">
              {s.allergensAndLabels}
            </AppText>
            <AppText variant="caption" tone="default">
              {details}
            </AppText>
            <AppText variant="caption">{s.checkAtCounter}</AppText>
          </View>
        </>
      )}

      <Button title={common.done} variant="secondary" onPress={onClose} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
  section: { gap: 8 },
  rate: { gap: 4, marginTop: 4 },
});
