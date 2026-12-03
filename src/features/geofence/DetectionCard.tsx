import "expo-sqlite/localStorage/install";

import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { AppState, Pressable, StyleSheet, Text, View } from "react-native";

import { checkDetection } from "./campus-detection";
import type { DetectionState } from "./detection-state";

// "Not now" hides the invitation on this phone for good; it stays one tap away in Settings.
const DISMISSED_KEY = "uni-radar.detection-card-dismissed";

// On the radar: invites people to turn on automatic detection, and says so when it's paused
// (e.g. the location permission was taken back), since then their status silently stops updating.
export function DetectionCard() {
  const router = useRouter();
  const [state, setState] = useState<DetectionState | null>(null);
  const [isDismissed, setIsDismissed] = useState(() => localStorage.getItem(DISMISSED_KEY) === "yes");

  async function refresh() {
    try {
      setState(await checkDetection());
    } catch {
      // Not worth an error on the radar; Settings shows the full state.
      setState(null);
    }
  }

  // Also after coming back from the explanation screen or the phone's settings.
  useFocusEffect(
    useCallback(() => {
      refresh();
      const listener = AppState.addEventListener("change", (appState) => {
        if (appState === "active") {
          refresh();
        }
      });
      return () => listener.remove();
    }, []),
  );

  if (state === "off" && !isDismissed) {
    return (
      <View style={styles.card}>
        <Text style={styles.title}>Turn on automatic detection</Text>
        <Text style={styles.text}>
          Your status then changes by itself when you arrive at campus and when you leave.
        </Text>
        <View style={styles.actions}>
          <Pressable onPress={() => router.push("/location-permission")} hitSlop={8}>
            <Text style={styles.action}>Turn on</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              localStorage.setItem(DISMISSED_KEY, "yes");
              setIsDismissed(true);
            }}
            hitSlop={8}
          >
            <Text style={styles.secondary}>Not now</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (state === "needs-permission" || state === "location-off") {
    return (
      <View style={[styles.card, styles.warning]}>
        <Text style={styles.title}>Automatic detection is paused</Text>
        <Text style={styles.text}>
          {state === "location-off"
            ? "Your phone's location is off, so your status isn't updated."
            : 'Location access is no longer "Allow all the time", so your status isn\'t updated.'}
        </Text>
        <View style={styles.actions}>
          <Pressable onPress={() => router.navigate("/settings")} hitSlop={8}>
            <Text style={styles.action}>Fix in Settings</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  card: {
    margin: 12,
    padding: 14,
    borderRadius: 12,
    backgroundColor: "#e8f0fe",
  },
  warning: {
    backgroundColor: "#fdf3e1",
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
  },
  text: {
    marginTop: 4,
    fontSize: 14,
    lineHeight: 20,
    color: "#444444",
  },
  actions: {
    flexDirection: "row",
    gap: 24,
    marginTop: 10,
  },
  action: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1a73e8",
  },
  secondary: {
    fontSize: 16,
    color: "#666666",
  },
});
