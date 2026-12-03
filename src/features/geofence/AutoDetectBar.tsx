import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Button,
  Linking,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";

import {
  checkDetection,
  hasDetectionPermissions,
  startCampusDetection,
  stopCampusDetection,
} from "./campus-detection";
import { formatEntry, type LogEntry } from "./detection-log";
import type { DetectionState } from "./detection-state";
import { getLog } from "./detection-storage";

const HINTS: Record<DetectionState, string> = {
  off: "Updates your status when you arrive at or leave campus.",
  on: "On. Your status updates when you arrive at or leave campus.",
  "needs-permission": 'Paused: Uni Radar needs location access set to "Allow all the time".',
  "location-off": "Paused: your phone's location is off.",
};

const CHECK_ERROR = "Couldn't check automatic detection.";
const CHANGE_ERROR = "Couldn't change automatic detection. Please try again.";

// The "Automatic detection" row at the top of the list.
export function AutoDetectBar() {
  const router = useRouter();
  // null until the first check has finished.
  const [state, setState] = useState<DetectionState | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastEntry, setLastEntry] = useState<LogEntry | null>(null);

  // Never throws: it's called without `await`, where an error would go uncaught.
  async function refresh() {
    // The background tasks may have written newer entries while the app was closed.
    setLastEntry(getLog()[0] ?? null);
    try {
      setState(await checkDetection());
      setError(null);
    } catch {
      setError(CHECK_ERROR);
    }
  }

  // Runs when this screen appears (also on the way back from the explanation screen or the
  // log), and while it's visible also when the app returns from the settings.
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
          <Text style={styles.label}>Automatic detection</Text>
          {state !== null && <Text style={styles.hint}>{HINTS[state]}</Text>}
          {lastEntry !== null && (
            <Pressable onPress={() => router.push("/detection-log")} hitSlop={6}>
              <Text style={styles.hint}>
                Last: {formatEntry(lastEntry, new Date())} <Text style={styles.link}>· Log</Text>
              </Text>
            </Pressable>
          )}
        </View>
        {(state === null || isBusy) && <ActivityIndicator style={styles.spinner} />}
        <Switch
          value={state !== null && state !== "off"}
          onValueChange={handleChange}
          disabled={state === null || isBusy}
          accessibilityLabel="Automatic detection"
        />
      </View>
      {state === "needs-permission" && (
        <View style={styles.settingsButton}>
          <Button title="Open settings" onPress={() => Linking.openSettings()} />
        </View>
      )}
      {error !== null && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#dddddd",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  text: {
    flex: 1,
  },
  label: {
    fontSize: 17,
    fontWeight: "600",
  },
  hint: {
    marginTop: 2,
    fontSize: 13,
    color: "#666666",
  },
  link: {
    color: "#1a73e8",
  },
  spinner: {
    marginRight: 8,
  },
  settingsButton: {
    marginTop: 8,
  },
  error: {
    marginTop: 8,
    color: "#b3261e",
  },
});
