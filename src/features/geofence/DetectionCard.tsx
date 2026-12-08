import "@/lib/install-local-storage";

import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { AppState } from "react-native";

import { InfoCard } from "@/components/ui/InfoCard";
import { ALWAYS_ALLOW } from "@/lib/platform";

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
      <InfoCard
        title="Turn on automatic detection"
        info={{
          title: "Automatic detection",
          text: [
            "Your status changes by itself when you arrive at campus and when you leave, even with the app closed.",
            "Your phone only works out whether you're on campus. No position ever leaves your phone.",
          ],
        }}
        primary={{ label: "Turn on", onPress: () => router.push("/location-permission") }}
        secondary={{
          label: "Not now",
          onPress: () => {
            localStorage.setItem(DISMISSED_KEY, "yes");
            setIsDismissed(true);
          },
        }}
      />
    );
  }

  if (state === "needs-permission" || state === "location-off") {
    return (
      <InfoCard
        tone="warning"
        title="Automatic detection is paused"
        text={
          state === "location-off"
            ? "Your phone's location is off."
            : `Location access is no longer "${ALWAYS_ALLOW}".`
        }
        primary={{ label: "Fix in Settings", onPress: () => router.navigate("/settings") }}
      />
    );
  }

  return null;
}
