import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Sheet } from "@/components/ui/Sheet";
import { haptic } from "@/lib/haptics";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { LevelDot } from "./LevelDot";
import type { StudyRoomId } from "./rooms";
import { studySpacesStrings } from "./strings";
import { reportStudySpace } from "./study-spaces-api";
import { levelText, reportOutcome, roomName, SPACE_LEVELS, type SpaceLevel } from "./study-spaces";

type ReportSheetProps = {
  // The room to report on, or null when closed.
  room: StudyRoomId | null;
  onClose: () => void;
  // After a report went through, so the list can refresh.
  onReported: () => void;
};

// How long "Thanks!" stays visible before the sheet closes by itself.
const CLOSE_AFTER_SENT_MS = 1400;

// "How full is it right now?": three one-tap answers (#222). Anonymous, gone after 45 minutes.
export function ReportSheet({ room, onClose, onReported }: ReportSheetProps) {
  const { colors } = useTheme();
  const s = useStrings(studySpacesStrings);
  const [busyLevel, setBusyLevel] = useState<SpaceLevel | null>(null);
  const [outcome, setOutcome] = useState<{ text: string; isSent: boolean } | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (closeTimer.current !== null) clearTimeout(closeTimer.current);
    },
    [],
  );

  // Closing clears the last answer, so the next room's sheet starts fresh.
  function close() {
    if (closeTimer.current !== null) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    setOutcome(null);
    onClose();
  }

  async function report(level: SpaceLevel) {
    if (room === null || busyLevel !== null) {
      return;
    }
    setBusyLevel(level);
    setOutcome(null);
    try {
      const next = reportOutcome(await reportStudySpace(room, level));
      setOutcome(next);
      haptic(next.isSent ? "success" : "error");
      if (next.isSent) {
        onReported();
        closeTimer.current = setTimeout(close, CLOSE_AFTER_SENT_MS);
      }
    } catch (e) {
      haptic("error");
      setOutcome({ text: e instanceof Error ? e.message : s.couldNotReport, isSent: false });
    } finally {
      setBusyLevel(null);
    }
  }

  return (
    <Sheet isOpen={room !== null} onClose={close} title={room === null ? s.howFull : roomName(room)} subtitle={s.sheetSubtitle}>
      <AppText variant="bodyStrong" style={styles.question}>
        {s.howFull}
      </AppText>
      <View style={styles.choices}>
        {SPACE_LEVELS.map((level) => (
          <Pressable
            key={level}
            onPress={() => report(level)}
            disabled={busyLevel !== null || outcome?.isSent === true}
            accessibilityRole="button"
            accessibilityLabel={levelText(level)}
            style={({ pressed }) => [
              styles.choice,
              { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
              pressed && styles.pressed,
            ]}
          >
            {busyLevel === level ? <ActivityIndicator color={colors.primary} /> : <LevelDot level={level} size={14} />}
            <AppText variant="bodyStrong">{levelText(level)}</AppText>
          </Pressable>
        ))}
      </View>
      {outcome !== null && (
        <AppText
          variant="caption"
          tone={outcome.isSent ? "here" : "danger"}
          style={styles.outcome}
          accessibilityLiveRegion="polite"
        >
          {outcome.isSent ? `✓ ${outcome.text}` : outcome.text}
        </AppText>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  question: { marginBottom: 10 },
  choices: { gap: 10 },
  choice: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
  },
  pressed: { opacity: 0.6 },
  outcome: { marginTop: 14, textAlign: "center" },
});
