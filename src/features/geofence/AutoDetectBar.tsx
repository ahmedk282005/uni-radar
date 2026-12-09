import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, AppState, Linking, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { TitleWithInfo } from "@/components/ui/InfoButton";
import { Toggle } from "@/components/ui/Toggle";
import { ALWAYS_ALLOW } from "@/lib/platform";
import { strings, useStrings } from "@/lib/i18n/strings";
import { detectionStrings } from "./strings";
import { useTheme } from "@/theme/ThemeProvider";

import {
  checkDetection,
  hasDetectionPermissions,
  startCampusDetection,
  stopCampusDetection,
} from "./campus-detection";
import type { DetectionState } from "./detection-state";

// Only a problem gets a line under the title; what detection does is behind the ⓘ (#117).
function hint(state: DetectionState): string | null {
  const s = strings(detectionStrings);
  switch (state) {
    case "needs-permission":
      return s.pausedNeedsPermission(ALWAYS_ALLOW);
    case "location-off":
      return s.pausedLocationOff;
    default:
      return null;
  }
}

// The "Automatic detection" row in Settings.
export function AutoDetectBar() {
  const s = useStrings(detectionStrings);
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
      setError(strings(detectionStrings).checkError);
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
      setError(strings(detectionStrings).changeError);
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <View style={styles.bar}>
      <View style={styles.row}>
        <View style={styles.text}>
          <TitleWithInfo title={s.automaticDetection} tuck info={{ title: s.automaticDetection, text: [s.info1, s.info2] }} />
          {state !== null && hint(state) !== null && <AppText variant="caption">{hint(state)}</AppText>}
        </View>
        {(state === null || isBusy) && <ActivityIndicator style={styles.spinner} color={colors.primary} />}
        <Toggle
          value={state !== null && state !== "off"}
          onValueChange={handleChange}
          disabled={state === null || isBusy}
          accessibilityLabel={s.automaticDetection}
        />
      </View>
      {state === "needs-permission" && (
        <Button title={s.openPhoneSettings} variant="secondary" onPress={() => Linking.openSettings()} style={styles.settingsButton} />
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
