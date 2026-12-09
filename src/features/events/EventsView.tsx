import { useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { SectionTitle } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { TitleWithInfo } from "@/components/ui/InfoButton";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { readEventFilter, rememberEventFilter } from "./event-filter";
import { EventRow } from "./EventRow";
import { EventSheet } from "./EventSheet";
import { dayLabel, groupByDay, matchesFilter, NOBODY_GOING, type EventFilter } from "./events";
import { eventStrings } from "./strings";
import { useCampusEvents } from "./use-campus-events";

// The Events part of the Campus tab (#217): what's on at TUHH from the AStA's and TUHH's calendars
// (chips pick one or both, #249), by day, with "I'm going" on each event and who of your people
// is going.
export function EventsView() {
  const { colors } = useTheme();
  const s = useStrings(eventStrings);
  const common = useStrings(commonStrings);
  const { events, going, error, saveError, now, isLoading, refresh, toggleGoing } = useCampusEvents();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [openEventId, setOpenEventId] = useState<string | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [filter, setFilter] = useState<EventFilter>(() => readEventFilter());
  const info = { title: s.aboutTitle, text: [s.about1, s.about2, s.about3] };
  const filters: { value: EventFilter; label: string }[] = [
    { value: "all", label: s.all },
    { value: "asta", label: s.asta },
    { value: "tuhh", label: s.tuhh },
  ];
  const caption = filter === "asta" ? s.fromAsta : filter === "tuhh" ? s.fromTuhh : s.fromAll;

  function pick(next: EventFilter) {
    rememberEventFilter(next);
    setFilter(next);
  }

  async function handleRefresh() {
    setIsRefreshing(true);
    await refresh();
    setIsRefreshing(false);
  }

  if (events === null) {
    // Nothing to show yet: loading, or the first load failed.
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        {isLoading ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : (
          <>
            <AppText variant="body" tone="muted" style={styles.centerText}>
              {error}
            </AppText>
            <Button title={common.retry} variant="secondary" onPress={handleRefresh} loading={isRefreshing} />
          </>
        )}
      </View>
    );
  }

  const days = groupByDay(
    events.filter((event) => matchesFilter(event, filter)),
    now,
  );
  const openEvent = events.find((event) => event.id === openEventId) ?? null;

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
        <View style={styles.chips}>
          {filters.map((choice) => (
            <Chip
              key={choice.value}
              label={choice.label}
              isSelected={filter === choice.value}
              onPress={() => pick(choice.value)}
            />
          ))}
        </View>

        <View style={styles.header}>
          <AppText variant="title" accessibilityRole="header">
            {s.comingUp}
          </AppText>
          <TitleWithInfo title={caption} variant="caption" tuck info={info} />
        </View>

        {error !== null && (
          <AppText variant="caption" tone="danger">
            {error}
          </AppText>
        )}
        {saveError !== null && (
          <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
            {saveError}
          </AppText>
        )}

        {days.length === 0 ? (
          <View style={styles.empty}>
            <AppText variant="heading" style={styles.centerText}>
              {s.noEventsTitle}
            </AppText>
            <AppText variant="body" tone="muted" style={styles.centerText}>
              {s.noEventsText}
            </AppText>
          </View>
        ) : (
          days.map((day) => (
            <View key={day.key}>
              <SectionTitle title={dayLabel(day.day, now, s)} />
              <View style={styles.list}>
                {day.events.map((event) => (
                  <EventRow
                    key={event.id}
                    event={event}
                    going={going.get(event.id) ?? NOBODY_GOING}
                    now={now}
                    onOpen={() => {
                      setOpenEventId(event.id);
                      setIsSheetOpen(true);
                    }}
                    onToggleGoing={() => toggleGoing(event.id)}
                  />
                ))}
              </View>
            </View>
          ))
        )}
      </ScrollView>
      <EventSheet
        isOpen={isSheetOpen && openEvent !== null}
        event={openEvent}
        going={openEvent === null ? NOBODY_GOING : (going.get(openEvent.id) ?? NOBODY_GOING)}
        now={now}
        onClose={() => setIsSheetOpen(false)}
        onToggleGoing={() => {
          if (openEvent !== null) toggleGoing(openEvent.id);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40, gap: 16 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 12 },
  centerText: { textAlign: "center" },
  // Same as the Mensa header: room for the ⓘ's touch area under the caption.
  header: { paddingBottom: 11, marginBottom: -11 },
  empty: { paddingVertical: 32, gap: 8 },
  chips: { flexDirection: "row", gap: 8 },
  list: { gap: 12 },
});
