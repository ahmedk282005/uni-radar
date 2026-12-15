import { useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { SectionTitle } from "@/components/ui/Card";
import { Sheet } from "@/components/ui/Sheet";
import { haptic } from "@/lib/haptics";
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
// (#249), by day, with "I'm going" on each event and who of your people is going. Which calendars
// is a small picker next to the heading (#300) rather than a second row of chips under the
// Campus switch.
export function EventsView() {
  const { colors } = useTheme();
  const s = useStrings(eventStrings);
  const common = useStrings(commonStrings);
  const { events, going, error, saveError, now, isLoading, refresh, toggleGoing } = useCampusEvents();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [openEventId, setOpenEventId] = useState<string | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [filter, setFilter] = useState<EventFilter>(() => readEventFilter());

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
        <View style={styles.header}>
          <AppText variant="title" accessibilityRole="header" style={styles.headerTitle}>
            {s.comingUp}
          </AppText>
          <SourcePicker filter={filter} onPick={pick} />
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
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  headerTitle: { flex: 1 },
  empty: { paddingVertical: 32, gap: 8 },
  list: { gap: 12 },
  // The picker's 44 pt touch area around a smaller pill.
  picker: { minHeight: 44, justifyContent: "center" },
  pickerPill: { flexDirection: "row", alignItems: "center", gap: 4, paddingLeft: 12, paddingRight: 8, paddingVertical: 6, borderRadius: 999 },
  pickerText: { fontWeight: "700" },
  pressed: { opacity: 0.7 },
  options: { gap: 4 },
  option: { flexDirection: "row", alignItems: "center", minHeight: 48, paddingHorizontal: 4 },
  optionText: { flex: 1 },
});

// "All ▾" next to the heading: which calendars (#249). A sheet with three choices, ticked one
// selected; the choice is kept on the phone (event-filter.ts).
function SourcePicker({ filter, onPick }: { filter: EventFilter; onPick: (next: EventFilter) => void }) {
  const { colors } = useTheme();
  const s = useStrings(eventStrings);
  const [isOpen, setIsOpen] = useState(false);
  const short = { all: s.all, asta: s.asta, tuhh: s.tuhh }[filter];
  const choices: { value: EventFilter; label: string }[] = [
    { value: "all", label: s.allCalendars },
    { value: "asta", label: s.asta },
    { value: "tuhh", label: s.tuhh },
  ];
  return (
    <>
      <Pressable
        onPress={() => {
          haptic("tap");
          setIsOpen(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={s.sourcePicker(short)}
        style={({ pressed }) => [styles.picker, pressed && styles.pressed]}
      >
        <View style={[styles.pickerPill, { backgroundColor: colors.surfaceMuted }]}>
          <AppText variant="caption" tone="default" style={styles.pickerText}>
            {short}
          </AppText>
          <Icon name={{ ios: "chevron.down", android: "keyboard_arrow_down" }} size={16} color={colors.text} />
        </View>
      </Pressable>
      <Sheet isOpen={isOpen} onClose={() => setIsOpen(false)} title={s.showFrom}>
        <View style={styles.options}>
          {choices.map((choice) => (
            <Pressable
              key={choice.value}
              onPress={() => {
                onPick(choice.value);
                setIsOpen(false);
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: filter === choice.value }}
              style={({ pressed }) => [styles.option, pressed && styles.pressed]}
            >
              <AppText variant="body" style={styles.optionText}>
                {choice.label}
              </AppText>
              {filter === choice.value && (
                <Icon name={{ ios: "checkmark", android: "check" }} size={20} color={colors.primary} />
              )}
            </Pressable>
          ))}
        </View>
      </Sheet>
    </>
  );
}
