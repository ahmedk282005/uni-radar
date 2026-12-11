import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { SettingsRow } from "@/components/ui/SettingsRow";
import { Sheet } from "@/components/ui/Sheet";
import { haptic } from "@/lib/haptics";
import { commonStrings } from "@/lib/i18n/common-strings";
import { strings, useStrings } from "@/lib/i18n/strings";
import { everyoneStrings } from "./strings";
import { useTheme } from "@/theme/ThemeProvider";

import { EVERYONE_AVATARS, type EveryoneAvatar } from "./avatars";
import { EmojiAvatar } from "./EmojiAvatar";
import { fetchMyAvatar, setMyAvatar } from "./everyone-api";

// Settings → Privacy → "Anonymous avatar" (#122): the animal people who don't know you see in Everyone
// instead of your name. Random at first; tap to pick another from the fixed list (no free text).
export function AvatarRow() {
  const { colors } = useTheme();
  const s = useStrings(everyoneStrings);
  const common = useStrings(commonStrings);
  // null until loaded.
  const [avatar, setAvatar] = useState<EveryoneAvatar | null>(null);
  const [isPicking, setIsPicking] = useState(false);
  // The one being saved, so its tile shows a spinner.
  const [saving, setSaving] = useState<EveryoneAvatar | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    fetchMyAvatar()
      .then((value) => {
        setAvatar(value);
        setError(null);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : strings(everyoneStrings).couldNotLoadAvatar));
  }, []);

  useEffect(load, [load]);

  async function pick(next: EveryoneAvatar) {
    if (next === avatar) {
      setIsPicking(false);
      return;
    }
    haptic("tap");
    setSaving(next);
    setError(null);
    try {
      setAvatar(await setMyAvatar(next));
      setIsPicking(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : s.couldNotSave);
    } finally {
      setSaving(null);
    }
  }

  return (
    <View>
      {avatar === null ? (
        <View style={styles.loadingRow}>
          <AppText variant="bodyStrong" style={styles.flex}>
            {s.anonymousAvatar}
          </AppText>
          {error === null ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Button title={common.retry} variant="plain" onPress={load} />
          )}
        </View>
      ) : (
        <SettingsRow
          title={s.anonymousAvatar}
          value={<EmojiAvatar avatar={avatar} size={32} />}
          onPress={() => {
            haptic("tap");
            setIsPicking(true);
          }}
          accessibilityLabel={s.changeAvatarLabel(avatar)}
        />
      )}
      {error !== null && !isPicking && (
        <AppText variant="caption" tone="danger" style={styles.error}>
          {error}
        </AppText>
      )}

      {isPicking && avatar !== null && (
        <Sheet isOpen onClose={() => setIsPicking(false)} title={s.pickAvatar} subtitle={s.pickAvatarSubtitle}>
          <View style={styles.grid} accessibilityRole="radiogroup">
            {EVERYONE_AVATARS.map((option) => {
              const isSelected = option === avatar;
              return (
                <Pressable
                  key={option}
                  onPress={() => pick(option)}
                  disabled={saving !== null}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isSelected, disabled: saving !== null }}
                  accessibilityLabel={option}
                  style={({ pressed }) => [
                    styles.tile,
                    { borderColor: isSelected ? colors.primary : "transparent" },
                    pressed && styles.pressed,
                  ]}
                >
                  {saving === option ? (
                    <ActivityIndicator color={colors.primary} />
                  ) : (
                    <EmojiAvatar avatar={option} size={42} />
                  )}
                </Pressable>
              );
            })}
          </View>
          {error !== null && (
            <AppText variant="caption" tone="danger">
              {error}
            </AppText>
          )}
        </Sheet>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  loadingRow: { flexDirection: "row", alignItems: "center", minHeight: 52, paddingHorizontal: 16, paddingVertical: 8 },
  flex: { flex: 1 },
  pressed: { opacity: 0.6 },
  error: { marginHorizontal: 16, marginBottom: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 6 },
  // Six to a row on a small phone: 6 × 50 + 5 × 6 fits the sheet's 335 pt.
  tile: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2.5,
    alignItems: "center",
    justifyContent: "center",
  },
});
