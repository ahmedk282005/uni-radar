import "@/lib/install-local-storage";

import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { AppState } from "react-native";

import { InfoCard } from "@/components/ui/InfoCard";
import { ALWAYS_ALLOW } from "@/lib/platform";

import { checkDetection } from "./campus-detection";
import type { DetectionState } from "./detection-state";
import { useStrings } from "@/lib/i18n/strings";
import { detectionStrings } from "./strings";

// "Not now" hides the invitation on this phone for good; it stays one tap away in Settings.
const DISMISSED_KEY = "uni-radar.detection-card-dismissed";

// On the radar: invites people to turn on automatic detection, and says so when it's paused
// (e.g. the location permission was taken back), since then their status silently stops updating.
export function DetectionCard() {
  const s = useStrings(detectionStrings);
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
        title={s.cardTitle}
        info={{
          title: s.automaticDetection,
          text: [
            s.cardInfo1,
            s.cardInfo2,
          ],
        }}
        primary={{ label: s.turnOn, onPress: () => router.push("/location-permission") }}
        secondary={{
          label: s.notNow,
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
        title={s.pausedTitle}
        text={
          state === "location-off"
            ? s.locationOff
            : s.noLongerAlways(ALWAYS_ALLOW)
        }
        primary={{ label: s.fixInSettings, onPress: () => router.navigate("/settings") }}
      />
    );
  }

  return null;
}
