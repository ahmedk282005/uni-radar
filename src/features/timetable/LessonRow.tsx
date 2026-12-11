import { Linking, Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { showMessage } from "@/lib/dialogs";
import { haptic } from "@/lib/haptics";
import { useStrings } from "@/lib/i18n/strings";
import { formatTime } from "@/lib/time";
import { uniLinksStrings } from "@/features/uni-links/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { timetableStrings } from "./strings";
import { isRunning, lessonKind, studIpLink, type Lesson } from "./timetable";

// One course in the timetable (#227): times, title, "Now" while it runs, what kind it is and the
// room. A tap opens your courses in Stud.IP, where its files are. Its own file because the
// "What's new" card shows two made-up rows with it.
export function LessonRow({ lesson, now }: { lesson: Lesson; now: Date }) {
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

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64, paddingHorizontal: 16, paddingVertical: 12 },
  // Today's courses that are over stay in the list, quieter.
  over: { opacity: 0.55 },
  times: { width: 52 },
  details: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 4 },
  tag: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1 },
  tagText: { fontWeight: "700", fontSize: 12, lineHeight: 17 },
});
