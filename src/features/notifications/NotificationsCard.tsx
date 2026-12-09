import "@/lib/install-local-storage";

import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { InfoCard } from "@/components/ui/InfoCard";

import { PUSH_SUPPORTED, readNotificationsState, turnOnNotifications } from "./push-registration";
import type { NotificationsState } from "./push-token";

// "Not now" hides the invitation on this phone for good; Settings → Notifications keeps it.
const DISMISSED_KEY = "uni-radar.notifications-card-dismissed";

type NotificationsCardProps = {
  userId: string;
};

// On the radar: invites people to turn on notifications, since nobody finds the switch in
// Settings by themselves (testers don't read instructions). One tap asks Android right here.
export function NotificationsCard({ userId }: NotificationsCardProps) {
  const [state, setState] = useState<NotificationsState | null>(null);
  const [isDismissed, setIsDismissed] = useState(() => localStorage.getItem(DISMISSED_KEY) === "yes");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Also after coming back from Settings, where it may have been turned on.
  useFocusEffect(
    useCallback(() => {
      readNotificationsState(userId)
        .then(setState)
        .catch(() => setState(null));
    }, [userId]),
  );

  if (!PUSH_SUPPORTED || state !== "off" || isDismissed) {
    return null;
  }

  async function turnOn() {
    setIsBusy(true);
    setError(null);
    try {
      const result = await turnOnNotifications(userId);
      if (result === "blocked") {
        // Android said no (or was told "don't ask again"): only the phone's settings can allow it.
        setError("Your phone blocks notifications from Campus Radar. Settings → Notifications shows how to allow them.");
        return;
      }
      setState(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't turn on notifications.");
    } finally {
      setIsBusy(false);
    }
  }

  function notNow() {
    localStorage.setItem(DISMISSED_KEY, "yes");
    setIsDismissed(true);
  }

  return (
    <InfoCard
      title="Turn on notifications"
      // Only an error shows on the card itself; what notifications are is behind the ⓘ (#117).
      text={error ?? undefined}
      info={{
        title: "Notifications",
        text: "Find out when friends make a plan or want to meet up. Only about Campus Radar, and never where you are.",
      }}
      primary={{ label: isBusy ? "Turning on…" : "Turn on", onPress: isBusy ? () => {} : turnOn }}
      secondary={{ label: "Not now", onPress: notNow }}
    />
  );
}
