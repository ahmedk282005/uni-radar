import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Toggle";
import { fetchMyStatus, rememberGhostMode } from "@/features/presence/ghost-mode";
import { useTheme } from "@/theme/ThemeProvider";

import { setGhostMode } from "./ghost-mode-switch";

type GhostModeRowProps = {
  userId: string;
};

export function GhostModeRow({ userId }: GhostModeRowProps) {
  const { colors } = useTheme();
  // null until loaded.
  const [isOn, setIsOn] = useState<boolean | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setError(null);
    try {
      const hidden = (await fetchMyStatus(userId)) === "hidden";
      // The server decides; the phone's flag follows (it may have changed on another phone).
      rememberGhostMode(hidden);
      setIsOn(hidden);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load ghost mode.");
    }
  }

  useEffect(() => {
    load();
  }, [userId]);

  async function handleChange(value: boolean) {
    setIsSaving(true);
    setError(null);
    try {
      await setGhostMode(userId, value);
      setIsOn(value);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't change ghost mode.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <View style={styles.row}>
      <View style={styles.line}>
        <View style={styles.text}>
          <AppText variant="bodyStrong">Ghost mode</AppText>
          <AppText variant="caption">
            {isOn
              ? 'On. Friends see you as "Hidden" and nothing about you is sent.'
              : 'Hide from all your groups. Friends see "Hidden" until you turn it off.'}
          </AppText>
        </View>
        {(isOn === null || isSaving) && error === null && <ActivityIndicator style={styles.spinner} color={colors.primary} />}
        <Toggle
          value={isOn ?? false}
          onValueChange={handleChange}
          disabled={isOn === null || isSaving}
          accessibilityLabel="Ghost mode"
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
