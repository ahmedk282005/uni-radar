import { Linking, Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { uniLinksStrings } from "@/features/uni-links/strings";
import { TUNE_URL } from "@/features/uni-links/uni-links";
import { showMessage } from "@/lib/dialogs";
import { haptic } from "@/lib/haptics";
import { useStrings } from "@/lib/i18n/strings";
import { formatDayTime } from "@/lib/time";
import { useTheme } from "@/theme/ThemeProvider";

import { tuneStrings } from "./strings";
import { summarize, type MessageRow } from "./tune-feed";

// One message from TUNE (#333): the exam and "New status · Klausur · 01.03.2027", or TUNE's own
// text for other messages, with when it came. Several messages with the same text are one row
// ("4 updates"). A tap opens it in TUNE, in the phone's browser, where people are signed in.
export function TuneMessageRow({ row, now }: { row: MessageRow; now: Date }) {
  const { colors } = useTheme();
  const s = useStrings(tuneStrings);
  const links = useStrings(uniLinksStrings);
  const { message, count } = row;
  const summary = summarize(message.title);
  const time = message.at === null ? null : formatDayTime(new Date(message.at), now);
  const heading = summary.kind === "exam-status" ? summary.exam : summary.text;
  const details =
    summary.kind === "exam-status"
      ? [s.newStatus, summary.examType, summary.date, count > 1 ? s.updates(count) : null]
      : [count > 1 ? s.updates(count) : null];
  const detailLine = details.filter((part): part is string => part !== null).join(" · ");

  async function open() {
    haptic("tap");
    // Only links into TUNE are kept from the feed (tune-feed.ts); without one, TUNE's start page.
    const url = message.link ?? TUNE_URL;
    try {
      await Linking.openURL(url);
    } catch {
      showMessage(links.couldNotOpen, url);
    }
  }

  return (
    <Pressable
      onPress={() => void open()}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceMuted }]}
      accessibilityRole="link"
      accessibilityLabel={s.rowLabel([heading, detailLine].filter((part) => part !== "").join(", "), time ?? "")}
      accessibilityHint={s.opensInTune}
    >
      <View style={styles.flex}>
        <AppText variant="bodyStrong" numberOfLines={summary.kind === "exam-status" ? 2 : 3}>
          {heading}
        </AppText>
        {detailLine !== "" && <AppText variant="caption">{detailLine}</AppText>}
      </View>
      <View style={styles.side}>
        {time !== null && <AppText variant="caption">{time}</AppText>}
        <Icon name={{ ios: "arrow.up.right", android: "open_in_new" }} size={18} color={colors.textMuted} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", gap: 12, minHeight: 44, paddingHorizontal: 16, paddingVertical: 12 },
  flex: { flex: 1, gap: 2 },
  side: { alignItems: "flex-end", gap: 6 },
});
