import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Sheet } from "@/components/ui/Sheet";
import { haptic } from "@/lib/haptics";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { PING_CHOICES, pingOutcome, type PingKind } from "./ping-kinds";
import { sendPing } from "./pings-api";
import { pingStrings } from "./strings";

type PingSheetProps = {
  // The friend at uni to ping, or null when closed.
  friend: { id: string; name: string } | null;
  onClose: () => void;
};

// How long "Sent" stays visible before the sheet closes by itself.
const CLOSE_AFTER_SENT_MS = 1200;

// "Ping Lena": four one-tap choices (#26). One notification on their phone, nothing else: no
// chat, no free text, nothing about where anyone is.
export function PingSheet({ friend, onClose }: PingSheetProps) {
  const { colors } = useTheme();
  const s = useStrings(pingStrings);
  const [busyKind, setBusyKind] = useState<PingKind | null>(null);
  const [outcome, setOutcome] = useState<{ text: string; isSent: boolean } | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // No timer left running after the radar goes away.
  useEffect(
    () => () => {
      if (closeTimer.current !== null) clearTimeout(closeTimer.current);
    },
    [],
  );

  // Closing clears the last answer, so the next friend's sheet starts fresh.
  function close() {
    if (closeTimer.current !== null) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    setOutcome(null);
    onClose();
  }

  async function ping(kind: PingKind) {
    if (friend === null || busyKind !== null) {
      return;
    }
    setBusyKind(kind);
    setOutcome(null);
    try {
      const { result, sent } = await sendPing(friend.id, kind);
      const next = pingOutcome(result, sent, friend.name);
      setOutcome(next);
      haptic(next.isSent ? "success" : "error");
      if (next.isSent) {
        closeTimer.current = setTimeout(close, CLOSE_AFTER_SENT_MS);
      }
    } catch (e) {
      haptic("error");
      setOutcome({ text: e instanceof Error ? e.message : s.couldNotSend, isSent: false });
    } finally {
      setBusyKind(null);
    }
  }

  return (
    <Sheet
      isOpen={friend !== null}
      onClose={close}
      title={friend === null ? s.ping : s.pingName(friend.name)}
      subtitle={s.subtitle}
    >
      <View style={styles.grid}>
        {PING_CHOICES.map((choice) => (
          <Pressable
            key={choice.kind}
            onPress={() => ping(choice.kind)}
            disabled={busyKind !== null || outcome?.isSent === true}
            accessibilityRole="button"
            accessibilityLabel={s.choiceLabel(s.label(choice.kind), friend?.name ?? null)}
            style={({ pressed }) => [
              styles.choice,
              { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
              pressed && styles.pressed,
            ]}
          >
            {busyKind === choice.kind ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <AppText style={styles.emoji}>{choice.emoji}</AppText>
            )}
            <AppText variant="bodyStrong">{s.label(choice.kind)}</AppText>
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
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  choice: {
    flexGrow: 1,
    flexBasis: "45%",
    minHeight: 76,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 12,
  },
  pressed: { opacity: 0.6 },
  emoji: { fontSize: 26, lineHeight: 32 },
  outcome: { marginTop: 14, textAlign: "center" },
});
