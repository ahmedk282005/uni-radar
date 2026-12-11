import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { haptic } from "@/lib/haptics";
import { currentLanguage, useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import type { FloatItem } from "./floats";
import { FloatingAvatars } from "./FloatingAvatars";
import { campusStrings } from "./strings";
import { formatCount } from "./tap-counter";
import type { FloatsBlocked } from "./use-campus-floats";

// Shown in the button before your own avatar is known (e.g. away from uni).
const WAVING = "🙋";
// How long the "works when you're at uni" hint stays after a tap.
const HINT_MS = 3000;

type ImHereCornerProps = {
  floats: FloatItem[];
  avatar: string | null;
  canSend: boolean;
  blocked: FloatsBlocked | null;
  // Everyone's taps so far (null: not known, nothing shown).
  total: number | null;
  onTap: () => void;
};

// "I'm here" next to the radar (#300, owner Dec 11: at the bottom of the page nobody found it),
// like the reaction button of a live stream: a round button in the radar's bottom-right corner,
// avatars rising from it over the radar. Always there, so people find it; dimmed away from uni,
// and a tap then says why instead of doing nothing.
export function ImHereCorner({ floats, avatar, canSend, blocked, total, onTap }: ImHereCornerProps) {
  const s = useStrings(campusStrings);
  const { colors } = useTheme();
  const [hint, setHint] = useState<string | null>(null);
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (hintTimer.current !== null) {
        clearTimeout(hintTimer.current);
      }
    },
    [],
  );

  function press() {
    if (canSend) {
      haptic("tap");
      onTap();
      return;
    }
    if (blocked === null) {
      // Still checking whether you may send; the button lights up in a moment.
      return;
    }
    haptic("error");
    setHint(blocked === "not-at-uni" ? s.imHereAtUniOnly : s.imHereEveryoneOnly);
    if (hintTimer.current !== null) {
      clearTimeout(hintTimer.current);
    }
    hintTimer.current = setTimeout(() => setHint(null), HINT_MS);
  }

  return (
    <View style={styles.corner} pointerEvents="box-none">
      <View>
        <FloatingAvatars floats={floats} />
        <Pressable
          onPress={press}
          accessibilityRole="button"
          accessibilityLabel={s.imHereLabel}
          accessibilityHint={
            canSend ? undefined : blocked === "not-in-everyone" ? s.imHereEveryoneOnly : s.imHereAtUniOnly
          }
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: colors.accentSoft, borderColor: colors.primary },
            !canSend && styles.dimmed,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.avatar}>{avatar ?? WAVING}</Text>
        </Pressable>
      </View>
      <AppText variant="caption" tone={canSend ? "primary" : "muted"} style={styles.label} numberOfLines={1}>
        {s.imHere}
      </AppText>
      {total !== null && total > 0 && <TapCount total={total} />}
      {hint !== null && (
        <View
          style={[styles.hint, { backgroundColor: colors.surface, borderColor: colors.border }]}
          accessibilityLiveRegion="polite"
        >
          <AppText variant="caption" tone="default">
            {hint}
          </AppText>
        </View>
      )}
    </View>
  );
}

// "12,345 taps": everyone's taps together, climbing as floats go by (owner, Dec 11).
function TapCount({ total }: { total: number }) {
  const s = useStrings(campusStrings);
  const shown = formatCount(total, currentLanguage());
  return (
    <AppText
      variant="caption"
      tone="muted"
      style={styles.count}
      numberOfLines={1}
      accessibilityLabel={s.tapCountLabel(shown)}
    >
      {s.tapCount(total, shown)}
    </AppText>
  );
}

const SIZE = 54;

const styles = StyleSheet.create({
  corner: { alignItems: "center", width: 84 },
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  avatar: { fontSize: 26, lineHeight: 32 },
  label: { marginTop: 4, fontWeight: "700" },
  count: { fontVariant: ["tabular-nums"] },
  dimmed: { opacity: 0.45 },
  pressed: { transform: [{ scale: 0.92 }] },
  // Opens to the left, over the radar's empty corner, so it never runs off the screen.
  hint: {
    position: "absolute",
    right: 0,
    bottom: SIZE + 26,
    width: 190,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
