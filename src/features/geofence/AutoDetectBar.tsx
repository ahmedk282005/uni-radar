import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, AppState, Linking, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Toggle";
import { ALWAYS_ALLOW } from "@/lib/platform";
import { useTheme } from "@/theme/ThemeProvider";

import {
  checkDetection,
  hasDetectionPermissions,
  startCampusDetection,
  stopCampusDetection,
} from "./campus-detection";
import type { DetectionState } from "./detection-state";

const HINTS: Record<DetectionState, string> = {
  off: "Updates your status when you arrive at or leave campus.",
  on: "On. Your status updates when you arrive at or leave campus.",
  "needs-permission": `Paused: Uni Radar needs location access set to "${ALWAYS_ALLOW}".`,
  "location-off": "Paused: your phone's location is off.",
};

const CHECK_ERROR = "Couldn't check automatic detection.";
const CHANGE_ERROR = "Couldn't change automatic detection. Please try again.";

// The "Automatic detection" row in Settings.
export function AutoDetectBar() {
  const router = useRouter();
  const { colors } = useTheme();
  // null until the first check has finished.
  const [state, setState] = useState<DetectionState | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Never throws: it's called without `await`, where an error would go uncaught.
  async function refresh() {
    try {
      setState(await checkDetection());
      setError(null);
    } catch {
      setError(CHECK_ERROR);
    }
  }

  // Runs when this screen appears (also on the way back from the explanation screen), and while it's visible also when the app returns from the settings.
  useFocusEffect(
    useCallback(() => {
      refresh();
      const appStateListener = AppState.addEventListener("change", (appState) => {
        if (appState === "active") {
          refresh();
        }
      });
      return () => appStateListener.remove();
    }, []),
  );

  async function handleChange(turnOn: boolean) {
    setIsBusy(true);
    setError(null);
    try {
      if (!turnOn) {
        await stopCampusDetection();
      } else if (await hasDetectionPermissions()) {
        setError(await startCampusDetection());
      } else {
        // The explanation screen asks for the permissions and starts detection.
        router.push("/location-permission");
        return;
      }
      await refresh();
    } catch {
      setError(CHANGE_ERROR);
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <View style={styles.bar}>
      <View style={styles.row}>
        <View style={styles.text}>
          <AppText variant="bodyStrong">Automatic detection</AppText>
          {state !== null && <AppText variant="caption">{HINTS[state]}</AppText>}
        </View>
        {(state === null || isBusy) && <ActivityIndicator style={styles.spinner} color={colors.primary} />}
        <Toggle
          value={state !== null && state !== "off"}
          onValueChange={handleChange}
          disabled={state === null || isBusy}
          accessibilityLabel="Automatic detection"
        />
      </View>
      {state === "needs-permission" && (
        <Button title="Open phone settings" variant="secondary" onPress={() => Linking.openSettings()} style={styles.settingsButton} />
      )}
      {error !== null && (
        <AppText variant="caption" tone="danger" style={styles.error}>
          {error}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { padding: 16 },
  row: { flexDirection: "row", alignItems: "center" },
  text: { flex: 1, gap: 2, paddingRight: 8 },
  spinner: { marginRight: 8 },
  settingsButton: { marginTop: 12 },
  error: { marginTop: 8 },
});
