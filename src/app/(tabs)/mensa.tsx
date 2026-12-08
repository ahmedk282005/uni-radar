import { useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { SectionTitle } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { TitleWithInfo } from "@/components/ui/InfoButton";
import { MealCard } from "@/features/mensa/MealCard";
import { dayChipLabel, dayTitle, defaultDayKey, splitMeals, upcomingDays } from "@/features/mensa/menu";
import { SidesCard } from "@/features/mensa/SidesCard";
import { useMensaMenu } from "@/features/mensa/use-mensa-menu";
import { formatDayTime } from "@/lib/time";
import { useTheme } from "@/theme/ThemeProvider";

// Where the menu comes from and what the codes mean: once a paragraph under the menu, now behind
// the ⓘ next to "Mensa Harburg" (#117). The allergy reminder also sits in each dish's details.
const MENU_INFO = {
  title: "About the menu",
  text: [
    "The Mensa Harburg at Denickestraße 22. Prices are student prices.",
    "The menu comes from OpenMensa, which reads the Studierendenwerk Hamburg's website.",
    "Codes like Mi or GlW (under “Allergens and labels”) are the Studierendenwerk's allergen and additive marks. Dishes can change on the day, so with an allergy, check at the counter.",
  ],
};

// Today's menu at the Mensa Harburg (#28), with the rest of the week one tap away. Its own tab
// (owner's pick) rather than a card on the radar, so the radar stays about who's at uni.
export default function Mensa() {
  const { colors } = useTheme();
  const { days, fetchedAt, isLoading, error, now, refresh } = useMensaMenu();
  const [isRefreshing, setIsRefreshing] = useState(false);
  // The day picked with a chip; until then (or once it's in the past) the default day.
  const [pickedDay, setPickedDay] = useState<string | null>(null);

  const shownDays = upcomingDays(days, now);
  const dayKey =
    pickedDay !== null && shownDays.some((day) => day.date === pickedDay) ? pickedDay : defaultDayKey(shownDays, now);
  const shownDay = shownDays.find((day) => day.date === dayKey);

  async function handleRefresh() {
    setIsRefreshing(true);
    await refresh();
    setIsRefreshing(false);
  }

  if (shownDay === undefined) {
    // Nothing to show yet: loading, failed, or simply no menu for the coming days.
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        {isLoading ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : (
          <>
            <AppText variant="heading" style={styles.centerText}>
              {error !== null ? "No menu right now" : "No menu for the next days"}
            </AppText>
            <AppText variant="body" tone="muted" style={styles.centerText}>
              {error !== null
                ? "Couldn't load the menu. Check your connection and try again."
                : "The Mensa is probably closed (weekend or holidays), or the next menu isn't out yet."}
            </AppText>
            <Button title="Try again" variant="secondary" onPress={handleRefresh} loading={isRefreshing} />
          </>
        )}
      </View>
    );
  }

  const { mains, sides } = splitMeals(shownDay.meals);

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      {shownDays.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
          style={styles.chipScroller}
        >
          {shownDays.map((day) => (
            <Chip
              key={day.date}
              label={dayChipLabel(day.date, now)}
              isSelected={day.date === shownDay.date}
              onPress={() => setPickedDay(day.date)}
            />
          ))}
        </ScrollView>
      )}

      <View style={styles.header}>
        <AppText variant="title" accessibilityRole="header">
          {dayTitle(shownDay.date)}
        </AppText>
        <TitleWithInfo title="Mensa Harburg · student prices" variant="caption" tuck info={MENU_INFO} />
      </View>

      {error !== null && fetchedAt !== null && (
        <AppText variant="caption" tone="danger">
          {`Couldn't refresh the menu. This is the one from ${formatDayTime(fetchedAt, now)}.`}
        </AppText>
      )}

      <View style={styles.list}>
        {mains.map((meal) => (
          <MealCard key={meal.id} meal={meal} />
        ))}
      </View>

      {sides.length > 0 && (
        <View>
          <SectionTitle title="Sides" />
          <SidesCard meals={sides} />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40, gap: 16 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 12 },
  centerText: { textAlign: "center" },
  // The ⓘ's 44 pt touch area reaches 11 pt below the caption (TitleWithInfo `tuck`): padding
  // keeps that inside this view, where touches arrive, and the negative margin keeps the spacing.
  header: { paddingBottom: 11, marginBottom: -11 },
  // Reaches the screen edges so chips scroll out of view instead of being cut at the margin.
  chipScroller: { marginHorizontal: -20 },
  chips: { gap: 8, paddingHorizontal: 20 },
  list: { gap: 12 },
});
