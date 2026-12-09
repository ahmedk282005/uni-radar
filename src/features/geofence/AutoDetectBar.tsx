import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, AppState, Linking, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { TitleWithInfo } from "@/components/ui/InfoButton";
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

// Only a problem gets a line under the title; what detection does is behind the ⓘ (#117).
const HINTS: Record<DetectionState, string | null> = {
  off: null,
  on: null,
  "needs-permission": `Paused: Campus Radar needs location access set to "${ALWAYS_ALLOW}".`,
  "location-off": "Paused: your phone's location is off.",
};

const INFO = {
  title: "Automatic detection",
  text: [
    "Your status changes by itself when you arrive at the TUHH campus and when you leave, even with the app closed.",
    "Your phone only works out whether you're on campus. Your position never leaves it.",
  ],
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
          <TitleWithInfo title="Automatic detection" tuck info={INFO} />
          {state !== null && HINTS[state] !== null && <AppText variant="caption">{HINTS[state]}</AppText>}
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
  // Less padding than other rows: the title line brings 11 pt of its own above and below, the
  // room its ⓘ's touch area needs (TitleWithInfo `tuck`).
  bar: { paddingHorizontal: 16, paddingVertical: 5 },
  row: { flexDirection: "row", alignItems: "center" },
  text: { flex: 1, gap: 2, paddingRight: 8, paddingVertical: 11 },
  spinner: { marginRight: 8 },
  settingsButton: { marginTop: 1, marginBottom: 11 },
  error: { marginBottom: 11 },
});
