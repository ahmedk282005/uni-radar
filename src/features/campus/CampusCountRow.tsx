import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { TitleWithInfo } from "@/components/ui/InfoButton";
import { Toggle } from "@/components/ui/Toggle";
import { commonStrings } from "@/lib/i18n/common-strings";
import { strings, useStrings } from "@/lib/i18n/strings";
import { campusStrings } from "./strings";
import { useTheme } from "@/theme/ThemeProvider";

import { everyoneInfo } from "@/features/everyone/everyone";

import { fetchCountedOnCampus, setCountedOnCampus } from "./campus-api";

type CampusCountRowProps = {
  userId: string;
};

// Settings → Privacy → "Show me in Everyone" (#122; "Count me on campus" in #100, same switch).
// On by default (the owner's pick, Dec 8–9): people who don't know you see your avatar, never your
// name, and you're counted on campus. Off, you're neither. Ghost mode is never in either way.
export function CampusCountRow({ userId }: CampusCountRowProps) {
  const { colors } = useTheme();
  const s = useStrings(campusStrings);
  const common = useStrings(commonStrings);
  // null until loaded.
  const [isOn, setIsOn] = useState<boolean | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    fetchCountedOnCampus(userId)
      .then((value) => {
        setIsOn(value);
        setError(null);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : strings(campusStrings).couldNotLoadSetting));
  }, [userId]);

  useEffect(load, [load]);

  async function handleChange(value: boolean) {
    setIsSaving(true);
    setError(null);
    try {
      await setCountedOnCampus(userId, value);
      setIsOn(value);
    } catch (e) {
      setError(e instanceof Error ? e.message : s.couldNotSave);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <View style={styles.row}>
      <View style={styles.line}>
        <View style={styles.text}>
          <TitleWithInfo title={s.showMeInEveryone} tuck info={everyoneInfo()} />
          {/* Only the state that isn't the default stays visible (#117). */}
          {isOn === false && <AppText variant="caption">{s.everyoneOff}</AppText>}
        </View>
        {(isOn === null || isSaving) && error === null && <ActivityIndicator style={styles.spinner} color={colors.primary} />}
        <Toggle
          value={isOn ?? false}
          onValueChange={handleChange}
          disabled={isOn === null || isSaving}
          accessibilityLabel={s.showMeInEveryone}
        />
      </View>
      {error !== null && (
        <View style={styles.errorBox}>
          <AppText variant="caption" tone="danger">
            {error}
          </AppText>
          {isOn === null && <Button title={common.retry} variant="plain" onPress={load} />}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Like the ghost mode row: the title line brings 11 pt of its own above and below, the room
  // its ⓘ's touch area needs (TitleWithInfo `tuck`).
  row: { paddingHorizontal: 16, paddingVertical: 5 },
  line: { flexDirection: "row", alignItems: "center" },
  text: { flex: 1, paddingRight: 8, paddingVertical: 11, gap: 2 },
  spinner: { marginRight: 8 },
  errorBox: { marginBottom: 11, alignItems: "flex-start" },
});
