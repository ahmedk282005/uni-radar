import { useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card, Divider, SectionTitle } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { PillButton } from "@/components/ui/PillButton";
import { showMessage } from "@/lib/dialogs";
import { haptic } from "@/lib/haptics";
import { useStrings } from "@/lib/i18n/strings";
import { formatDayTime, formatTime } from "@/lib/time";
import { uniLinksStrings } from "@/features/uni-links/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { timetableStrings } from "./strings";
import {
  daysAhead,
  defaultDay,
  isRunning,
  lessonKind,
  lessonsOn,
  studIpLink,
  timetableDays,
  type Lesson,
} from "./timetable";
import { TimetableSheet } from "./TimetableSheet";
import { useTimetable } from "./use-timetable";

// The course planner at the top of the Wallet tab (#227, owner's pick): this week's courses and
// Gruppenübungen from TUNE, one day at a time like the Mensa menu. A tap on a course opens your
// courses in Stud.IP, where its files are.
export function TimetableSection({ userId }: { userId: string }) {
  const s = useStrings(timetableStrings);
  const { timetable, now, isUpdating, updateError, addFromLink, addFromFile, updateNow, remove } = useTimetable(userId);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  // The day picked with a chip; until then (or once it's in the past) the default day.
  const [pickedDay, setPickedDay] = useState<string | null>(null);

  const lessons = timetable?.lessons ?? [];
  const days = timetableDays(lessons, now);
  const day = pickedDay !== null && days.includes(pickedDay) ? pickedDay : defaultDay(lessons, days, now);
  const info = { title: s.title, text: [s.info, s.staysHere] };

  return (
    <View>
      <SectionTitle
        title={s.title}
        info={info}
        action={
          timetable === null ? undefined : (
            <PillButton
              title={s.change}
              icon={{ ios: "pencil", android: "edit" }}
              accessibilityLabel={s.changeLabel}
              onPress={() => setIsSheetOpen(true)}
            />
          )
        }
      />
      {timetable === null ? (
        <EmptyCard onAdd={() => setIsSheetOpen(true)} />
      ) : (
        <>
          {days.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chips}
              style={styles.chipScroller}
            >
              {days.map((key) => (
                <Chip
                  key={key}
                  label={dayChipLabel(key, now, s)}
                  isSelected={key === day}
                  onPress={() => setPickedDay(key)}
                />
              ))}
            </ScrollView>
          )}
          <Card padded={false}>
            {day === null ? (
              <AppText variant="body" tone="muted" style={styles.empty}>
                {s.noCourses}
              </AppText>
            ) : (
              lessonsOn(lessons, day).map((lesson, index) => (
                <View key={lesson.id}>
                  {index > 0 && <Divider />}
                  <LessonRow lesson={lesson} now={now} />
                </View>
              ))
            )}
          </Card>
          {updateError !== null && (
            <AppText variant="caption" tone="danger" style={styles.error}>
              {s.oldTimetable(formatDayTime(new Date(timetable.updatedAt), now))}
            </AppText>
          )}
        </>
      )}
      <TimetableSheet
        isOpen={isSheetOpen}
        onClose={() => setIsSheetOpen(false)}
        timetable={timetable}
        now={now}
        isUpdating={isUpdating}
        addFromLink={addFromLink}
        addFromFile={addFromFile}
        updateNow={updateNow}
        remove={remove}
      />
    </View>
  );
}

function EmptyCard({ onAdd }: { onAdd: () => void }) {
  const { colors } = useTheme();
  const s = useStrings(timetableStrings);
  return (
    <Card>
      <View style={styles.header}>
        <View style={[styles.icon, { backgroundColor: colors.accentSoft }]}>
          <Icon name={{ ios: "calendar", android: "calendar_month" }} size={26} color={colors.primary} />
        </View>
        <AppText variant="heading" style={styles.flex}>
          {s.addTimetable}
        </AppText>
      </View>
      <Button title={s.addButton} onPress={onAdd} style={styles.firstButton} />
    </Card>
  );
}

function LessonRow({ lesson, now }: { lesson: Lesson; now: Date }) {
  const { colors } = useTheme();
  const s = useStrings(timetableStrings);
  const links = useStrings(uniLinksStrings);
  const from = formatTime(new Date(lesson.start));
  const to = formatTime(new Date(lesson.end));
  const running = isRunning(lesson, now);
  const over = lesson.end <= now.getTime();
  const kind = lessonKind(lesson.title);
  const kindLabel = kind === null ? null : s.kind(kind);
  // No tag when the title already says it ("Mathematik II - Gruppenübung 3").
  const showKind = kindLabel !== null && !lesson.title.toLowerCase().includes(kindLabel.toLowerCase());

  async function open() {
    haptic("tap");
    const url = studIpLink(lesson);
    try {
      // The phone's own browser, where people are signed in to Stud.IP (#228).
      await Linking.openURL(url);
    } catch {
      showMessage(links.couldNotOpen, url);
    }
  }

  return (
    <Pressable
      onPress={() => void open()}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceMuted }, over && styles.over]}
      accessibilityRole="link"
      accessibilityLabel={s.lessonLabel(lesson.title, from, to, lesson.location)}
      accessibilityHint={s.opensStudIp}
    >
      <View style={styles.times}>
        <AppText variant="bodyStrong">{from}</AppText>
        <AppText variant="caption">{to}</AppText>
      </View>
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{lesson.title}</AppText>
        {(lesson.location !== null || showKind || running) && (
          <View style={styles.details}>
            {running && <Tag label={s.now} tone="here" />}
            {showKind && kindLabel !== null && <Tag label={kindLabel} tone="muted" />}
            {lesson.location !== null && (
              <AppText variant="caption" style={styles.shrink}>
                {lesson.location}
              </AppText>
            )}
          </View>
        )}
      </View>
      <Icon name={{ ios: "arrow.up.right", android: "open_in_new" }} size={18} color={colors.textMuted} />
    </Pressable>
  );
}

function Tag({ label, tone }: { label: string; tone: "here" | "muted" }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.tag, { backgroundColor: tone === "here" ? colors.hereSoft : colors.surfaceMuted }]}>
      <AppText variant="caption" tone={tone === "here" ? "here" : "muted"} style={styles.tagText}>
        {label}
      </AppText>
    </View>
  );
}

// "Today", "Tomorrow", "Thu", and with the date once the weekday alone could mean this week or
// next ("Mon 14.12.").
function dayChipLabel(
  key: string,
  now: Date,
  s: { today: string; tomorrow: string; weekdayShort: (day: number) => string },
): string {
  const ahead = daysAhead(key, now);
  if (ahead === 0) return s.today;
  if (ahead === 1) return s.tomorrow;
  const [year, month, dayOfMonth] = key.split("-").map(Number);
  const date = new Date(year, month - 1, dayOfMonth);
  const weekday = s.weekdayShort(date.getDay());
  return ahead < 7 ? weekday : `${weekday} ${date.getDate()}.${date.getMonth() + 1}.`;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 14 },
  icon: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  firstButton: { marginTop: 16 },
  chipScroller: { marginHorizontal: -20, marginBottom: 10 },
  chips: { gap: 8, paddingHorizontal: 20 },
  empty: { padding: 16 },
  error: { marginTop: 8, marginHorizontal: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64, paddingHorizontal: 16, paddingVertical: 12 },
  // Today's courses that are over stay in the list, quieter.
  over: { opacity: 0.55 },
  times: { width: 52 },
  details: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 4 },
  tag: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1 },
  tagText: { fontWeight: "700", fontSize: 12, lineHeight: 17 },
});

