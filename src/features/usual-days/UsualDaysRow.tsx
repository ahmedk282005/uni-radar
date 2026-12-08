import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { TitleWithInfo } from "@/components/ui/InfoButton";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/ThemeProvider";

import { toggleDay, WEEKDAYS, type Weekday } from "./usual-days";
import { fetchMyUsualDays, saveMyUsualDays } from "./usual-days-api";

const INFO = {
  title: "Usual uni days",
  text: [
    "Pick the weekdays you're usually at uni, so friends can plan ahead. Friends in your groups see them under your name on a group's page, for example “Usually Tue, Thu”.",
    "You set them by hand: the app never works them out from where you've been. Ghost mode doesn't hide them, because they say nothing about where you are right now.",
  ],
};

type UsualDaysRowProps = {
  userId: string;
};

// Settings → Profile → "Usual uni days" (#120). Each tap saves at once, so there's no Save button
// to forget.
export function UsualDaysRow({ userId }: UsualDaysRowProps) {
  const { colors } = useTheme();
  // null until loaded.
  const [days, setDays] = useState<Weekday[] | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Taps don't wait for the server: the newest choice is kept here and sent once the previous save
  // has finished, so quick taps never arrive out of order. `saved` is what to go back to if it fails.
  const wanted = useRef<Weekday[]>([]);
  const saved = useRef<Weekday[]>([]);
  const isSending = useRef(false);

  const load = useCallback(() => {
    fetchMyUsualDays(userId)
      .then((loaded) => {
        wanted.current = loaded;
        saved.current = loaded;
        setDays(loaded);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Couldn't load your usual days."));
  }, [userId]);

  useEffect(load, [load]);

  function retry() {
    setError(null);
    load();
  }

  async function sendNewest() {
    if (isSending.current) {
      return;
    }
    isSending.current = true;
    setIsSaving(true);
    try {
      let sent: Weekday[];
      do {
        sent = wanted.current;
        saved.current = await saveMyUsualDays(sent);
      } while (sent !== wanted.current);
    } catch (e) {
      wanted.current = saved.current;
      setDays(saved.current);
      setError(e instanceof Error ? e.message : "Couldn't save your usual days.");
    } finally {
      isSending.current = false;
      setIsSaving(false);
    }
  }

  function handlePress(day: Weekday) {
    const next = toggleDay(wanted.current, day);
    wanted.current = next;
    setDays(next);
    setError(null);
    haptic("tap");
    sendNewest();
  }

  return (
    <View style={styles.row}>
      <View style={styles.line}>
        <View style={styles.text}>
          <TitleWithInfo title="Usual uni days" tuck info={INFO} />
        </View>
        {(days === null || isSaving) && error === null && (
          <ActivityIndicator color={colors.primary} accessibilityLabel={days === null ? "Loading" : "Saving"} />
        )}
      </View>
      {days !== null && (
        <View style={styles.days}>
          {WEEKDAYS.map(({ day, short, long }) => {
            const isPicked = days.includes(day);
            return (
              <Pressable
                key={day}
                onPress={() => handlePress(day)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isPicked }}
                accessibilityLabel={long}
                style={({ pressed }) => [
                  styles.day,
                  {
                    backgroundColor: isPicked ? colors.primary : colors.surface,
                    borderColor: isPicked ? colors.primary : colors.border,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <AppText
                  variant="bodyStrong"
                  numberOfLines={1}
                  style={[styles.dayText, { color: isPicked ? colors.onPrimary : colors.text }]}
                >
                  {short}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      )}
      {error !== null && (
        <AppText variant="caption" tone="danger" style={styles.error}>
          {error}
        </AppText>
      )}
      {error !== null && days === null && <Button title="Try again" variant="plain" onPress={retry} />}
    </View>
  );
}

const styles = StyleSheet.create({
  // Less padding above than other rows: the title line brings 11 pt of its own, the room its ⓘ's
  // touch area needs (TitleWithInfo `tuck`).
  row: {
    paddingHorizontal: 16,
    paddingTop: 5,
    paddingBottom: 16,
    alignItems: "flex-start",
  },
  line: { flexDirection: "row", alignItems: "center", alignSelf: "stretch" },
  text: { flex: 1, paddingRight: 8, paddingVertical: 11 },
  // Five equal buttons across the card: fits a small phone without wrapping.
  days: { flexDirection: "row", alignSelf: "stretch", gap: 6, marginTop: 4 },
  day: {
    flex: 1,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  dayText: { fontSize: 15 },
  pressed: { opacity: 0.75 },
  error: { marginTop: 8 },
});
