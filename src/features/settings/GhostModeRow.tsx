import { useEffect, useState } from "react";
import { ActivityIndicator, Button, StyleSheet, Switch, Text, View } from "react-native";

import { fetchMyStatus, rememberGhostMode } from "@/features/presence/ghost-mode";

import { setGhostMode } from "./ghost-mode-switch";

type GhostModeRowProps = {
  userId: string;
};

export function GhostModeRow({ userId }: GhostModeRowProps) {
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
          <Text style={styles.label}>Ghost mode</Text>
          <Text style={styles.hint}>
            {isOn
              ? 'On. Friends see you as "Hidden" and nothing about you is sent.'
              : 'Hide from all your groups. Friends see "Hidden" until you turn it off.'}
          </Text>
        </View>
        {(isOn === null || isSaving) && error === null && <ActivityIndicator style={styles.spinner} />}
        <Switch
          value={isOn ?? false}
          onValueChange={handleChange}
          disabled={isOn === null || isSaving}
          accessibilityLabel="Ghost mode"
        />
      </View>
      {error !== null && (
        <View style={styles.errorBox}>
          <Text style={styles.error}>{error}</Text>
          {isOn === null && <Button title="Try again" onPress={load} />}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 16, paddingVertical: 12 },
  line: { flexDirection: "row", alignItems: "center" },
  text: { flex: 1, paddingRight: 8 },
  label: { fontSize: 17, fontWeight: "600" },
  hint: { marginTop: 2, fontSize: 13, color: "#666666" },
  spinner: { marginRight: 8 },
  errorBox: { marginTop: 8, alignItems: "flex-start" },
  error: { color: "#b3261e", marginBottom: 4 },
});
