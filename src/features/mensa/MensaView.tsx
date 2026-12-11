import { useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { SectionTitle } from "@/components/ui/Card";
import { TitleWithInfo } from "@/components/ui/InfoButton";
import { commonStrings } from "@/lib/i18n/common-strings";
import { haptic } from "@/lib/haptics";
import { useStrings } from "@/lib/i18n/strings";
import { formatDayTime } from "@/lib/time";
import { happyHourStart } from "@/features/reminders/happy-hour";
import { reminderStrings } from "@/features/reminders/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { DishList } from "./DishList";
import { DishSheet } from "./DishSheet";
import { dayDateLine, dayHeadline, defaultDayKey, mealTitle, splitMeals, upcomingDays } from "./menu";
import { canRate, NO_RATING } from "./ratings";
import { mensaStrings } from "./strings";
import type { Meal } from "./types";
import { useDishRatings } from "./use-dish-ratings";
import { useMensaMenu } from "./use-mensa-menu";

// Today's menu at the Mensa Harburg (#28), with the rest of the week one arrow away. Its own tab
// at first (owner's pick over a card on the radar); since the events (#217) the Mensa part of
// the Campus tab.
//
// Calm on purpose (#294, owner Dec 11: "too crowded, too many ratings"): a day header, the dishes
// as one list with a single rating each, details and your own stars in a sheet on tap. The
// "Who's going to the Mensa?" time voting (#285) and the lunch-plan button are gone from here.
export function MensaView() {
  const { colors } = useTheme();
  const s = useStrings(mensaStrings);
  const common = useStrings(commonStrings);
  const menuInfo = { title: s.aboutTheMenu, text: [s.about1, s.about4, s.about2, s.about3] };
  const { days, fetchedAt, isLoading, error, now, refresh } = useMensaMenu();
  const [isRefreshing, setIsRefreshing] = useState(false);
  // The day picked with the arrows; until then (or once it's in the past) the default day.
  const [pickedDay, setPickedDay] = useState<string | null>(null);
  // The dish whose details sheet is open.
  const [openMeal, setOpenMeal] = useState<Meal | null>(null);

  const shownDays = upcomingDays(days, now);
  const dayKey =
    pickedDay !== null && shownDays.some((day) => day.date === pickedDay) ? pickedDay : defaultDayKey(shownDays, now);
  const dayIndex = shownDays.findIndex((day) => day.date === dayKey);
  const shownDay = dayIndex >= 0 ? shownDays[dayIndex] : undefined;
  // Everyone's stars for the dishes on screen (#245), by the name the app shows.
  const ratings = useDishRatings(shownDay?.meals.map(mealTitle) ?? []);
  const isToday = shownDay !== undefined && canRate(shownDay.date, now);

  async function handleRefresh() {
    setIsRefreshing(true);
    await Promise.all([refresh(), ratings.refresh()]);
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
              {error !== null ? s.noMenuNow : s.noMenuNextDays}
            </AppText>
            <AppText variant="body" tone="muted" style={styles.centerText}>
              {error !== null ? s.loadFailed : s.probablyClosed}
            </AppText>
            <Button title={common.retry} variant="secondary" onPress={handleRefresh} loading={isRefreshing} />
          </>
        )}
      </View>
    );
  }

  const { mains, sides } = splitMeals(shownDay.meals);
  const previous = dayIndex > 0 ? shownDays[dayIndex - 1] : undefined;
  const next = dayIndex < shownDays.length - 1 ? shownDays[dayIndex + 1] : undefined;

  return (
    <>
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
        <View style={styles.header}>
          <View style={styles.headerText}>
            <AppText variant="title" accessibilityRole="header">
              {dayHeadline(shownDay.date, now)}
            </AppText>
            {/* The ⓘ's 44 pt touch area reaches 11 pt below the caption (`tuck`): the header's
                padding keeps that inside this view, where touches arrive. */}
            <TitleWithInfo
              title={`${dayDateLine(shownDay.date, now)} · ${s.mensaHarburg}`}
              variant="caption"
              tuck
              info={menuInfo}
            />
          </View>
          <DayArrow direction="back" label={s.previousDay} onPress={previous && (() => setPickedDay(previous.date))} />
          <DayArrow direction="forward" label={s.nextDay} onPress={next && (() => setPickedDay(next.date))} />
        </View>

        {error !== null && fetchedAt !== null && (
          <AppText variant="caption" tone="danger">
            {s.oldMenu(formatDayTime(fetchedAt, now))}
          </AppText>
        )}

        {ratings.error !== null && (
          <AppText variant="caption" tone="danger">
            {ratings.error}
          </AppText>
        )}

        <DishList meals={mains} ratings={ratings.ratings} onOpen={setOpenMeal} />

        {sides.length > 0 && (
          <View>
            <SectionTitle title={s.sides} />
            <DishList meals={sides} ratings={ratings.ratings} isSides onOpen={setOpenMeal} />
          </View>
        )}

        <HappyHourLine day={shownDay.date} />
      </ScrollView>

      <DishSheet
        meal={openMeal}
        rating={openMeal === null ? NO_RATING : (ratings.ratings.get(mealTitle(openMeal)) ?? NO_RATING)}
        canRate={isToday}
        onRate={ratings.rate}
        saveError={ratings.saveError}
        onClose={() => setOpenMeal(null)}
      />
    </>
  );
}

// ‹ and › next to the day: a round 44 pt button each, faded out at the first and last day.
function DayArrow({
  direction,
  label,
  onPress,
}: {
  direction: "back" | "forward";
  label: string;
  onPress: (() => void) | undefined;
}) {
  const { colors } = useTheme();
  const isDisabled = onPress === undefined;
  return (
    <Pressable
      onPress={() => {
        haptic("tap");
        onPress?.();
      }}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled }}
      style={({ pressed }) => [
        styles.arrow,
        { backgroundColor: colors.surface, borderColor: colors.border },
        isDisabled && styles.arrowDisabled,
        pressed && styles.pressed,
      ]}
    >
      <Icon
        name={
          direction === "back"
            ? { ios: "chevron.left", android: "chevron_left" }
            : { ios: "chevron.right", android: "chevron_right" }
        }
        size={20}
        color={colors.primary}
      />
    </Pressable>
  );
}

// The Cafeteria's happy hour that day (#220), quietly under the menu: handy, but not the menu.
function HappyHourLine({ day }: { day: string }) {
  const s = useStrings(reminderStrings);
  const start = happyHourStart("cafeteria", day);
  if (start === null) {
    return null;
  }
  const time = `${String(start[0]).padStart(2, "0")}:${String(start[1]).padStart(2, "0")}`;
  return (
    <AppText variant="caption" style={styles.footer}>
      {s.happyHourLine(time)}
    </AppText>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40, gap: 16 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 12 },
  centerText: { textAlign: "center" },
  header: { flexDirection: "row", alignItems: "center", gap: 8, paddingBottom: 11, marginBottom: -11 },
  headerText: { flex: 1 },
  arrow: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  arrowDisabled: { opacity: 0.35 },
  pressed: { opacity: 0.6 },
  footer: { textAlign: "center", paddingHorizontal: 12 },
});
