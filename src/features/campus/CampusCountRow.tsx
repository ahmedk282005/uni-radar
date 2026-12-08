import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Toggle";
import { useTheme } from "@/theme/ThemeProvider";

import { fetchCountedOnCampus, setCountedOnCampus } from "./campus-api";

type CampusCountRowProps = {
  userId: string;
};

// Settings → Privacy → "Count me in the campus number" (#100). On by default (the owner's pick,
// so the number means something from day one); ghost mode is never counted either way.
export function CampusCountRow({ userId }: CampusCountRowProps) {
  const { colors } = useTheme();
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
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Couldn't load this setting."));
  }, [userId]);

  useEffect(load, [load]);

  async function handleChange(value: boolean) {
    setIsSaving(true);
    setError(null);
    try {
      await setCountedOnCampus(userId, value);
      setIsOn(value);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <View style={styles.row}>
      <View style={styles.line}>
        <View style={styles.text}>
          <AppText variant="bodyStrong">Count me in the campus number</AppText>
          <AppText variant="caption">
            {isOn === false
              ? "Off. You're left out of the number on the radar."
              : "Adds you to the campus number. Nobody sees your name."}
          </AppText>
        </View>
        {(isOn === null || isSaving) && error === null && <ActivityIndicator style={styles.spinner} color={colors.primary} />}
        <Toggle
          value={isOn ?? false}
          onValueChange={handleChange}
          disabled={isOn === null || isSaving}
          accessibilityLabel="Count me in the campus number"
        />
      </View>
      {error !== null && (
        <View style={styles.errorBox}>
          <AppText variant="caption" tone="danger">
            {error}
          </AppText>
          {isOn === null && <Button title="Try again" variant="plain" onPress={load} />}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { padding: 16 },
  line: { flexDirection: "row", alignItems: "center" },
  text: { flex: 1, paddingRight: 8, gap: 2 },
  spinner: { marginRight: 8 },
  errorBox: { marginTop: 8, alignItems: "flex-start" },
});
