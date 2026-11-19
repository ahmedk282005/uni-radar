import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Button,
  Linking,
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
import { needsRestart, type DetectionState } from "./detection-state";
import { formatLastEvent, type LastEvent } from "./last-event";
import { getLastEvent } from "./last-event-storage";

const HINTS: Record<DetectionState, string> = {
  off: "Updates your status when you arrive at or leave campus.",
  on: "On. Your status updates when you arrive at or leave campus.",
  "needs-permission": 'Paused: Uni Radar needs location access set to "Allow all the time".',
  "location-off": "Paused: your phone's location is off.",
};

const CHECK_ERROR = "Couldn't check automatic detection.";
const CHANGE_ERROR = "Couldn't change automatic detection. Please try again.";

// The "Automatic detection" row at the top of the list (milestone 5).
export function AutoDetectBar() {
  const router = useRouter();
  // null until the first check has finished.
  const [state, setState] = useState<DetectionState | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastEvent, setLastEvent] = useState<LastEvent | null>(null);
  // A ref as well as state because `refresh` below is taken from the first render, where
  // `state` would stay null forever. A ref always holds the current value.
  const lastState = useRef<DetectionState | null>(null);

  function showState(next: DetectionState) {
    lastState.current = next;
    setState(next);
  }

  // Never throws: it's called without `await`, where an error would go uncaught.
  async function refresh() {
    // The background task may have written a newer event while the app was closed.
    setLastEvent(getLastEvent());
    try {
      const next = await checkDetection();
      if (needsRestart(lastState.current, next)) {
        await startCampusDetection();
      }
      showState(next);
      setError(null);
    } catch {
      setError(CHECK_ERROR);
    }
  }

  // Runs when this screen appears, including on the way back from the explanation screen, and
  // while it's visible also when the app returns from the settings.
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
      showState(await checkDetection());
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
          {lastEvent !== null && (
            <Text style={styles.hint}>Last event: {formatLastEvent(lastEvent, new Date())}</Text>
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
