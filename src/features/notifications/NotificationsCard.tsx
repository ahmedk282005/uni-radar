import "@/lib/install-local-storage";

import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { InfoCard } from "@/components/ui/InfoCard";
import { useOneAtATime } from "@/components/ui/OneAtATime";

import { fetchMissedPings } from "./notifications-api";
import { afterNudgeDismissal, shouldShowMissed } from "./missed-nudge";
import { loadNudgeRecord, storeNudgeRecord } from "./missed-nudge-storage";
import { PUSH_SUPPORTED, readNotificationsState, turnOnNotifications } from "./push-registration";
import type { NotificationsState } from "./push-token";
import { useStrings } from "@/lib/i18n/strings";
import { notificationStrings } from "./strings";

// "Not now" hides the invitation on this phone for good; Settings → Notifications keeps it.
const DISMISSED_KEY = "uni-radar.notifications-card-dismissed";

type NotificationsCardProps = {
  userId: string;
  // Plans of your friends that you haven't answered (#254), counted by the radar, which has them.
  plansWithoutYou: number;
};

// On the radar: invites people to turn on notifications, since nobody finds the switch in
// Settings by themselves (testers don't read instructions). One tap asks Android right here.
export function NotificationsCard({ userId, plansWithoutYou }: NotificationsCardProps) {
  const s = useStrings(notificationStrings);
  const [state, setState] = useState<NotificationsState | null>(null);
  const [isDismissed, setIsDismissed] = useState(() => localStorage.getItem(DISMISSED_KEY) === "yes");
  // Pings that reached nobody because notifications were off (#254); null until asked.
  const [missedPings, setMissedPings] = useState<number | null>(null);
  const [nudgeRecord, setNudgeRecord] = useState(() => loadNudgeRecord(userId));
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Also after coming back from Settings, where it may have been turned on.
  useFocusEffect(
    useCallback(() => {
      readNotificationsState(userId)
        .then(async (next) => {
          // Only people with notifications off have something to be told about.
          setMissedPings(next === "off" ? await fetchMissedPings() : null);
          setState(next);
        })
        .catch(() => setState(null));
    }, [userId]),
  );

  const isOff = PUSH_SUPPORTED && state === "off" && missedPings !== null;
  const missed = { pings: missedPings ?? 0, plans: plansWithoutYou };
  const showsMissed = isOff && shouldShowMissed(missed, nudgeRecord, new Date());
  // "Not now" on the ordinary card is for good; the "missed" card has its own, gentler rules.
  const mayShow = useOneAtATime("notifications", isOff && (showsMissed || !isDismissed));
  if (!mayShow) {
    return null;
  }

  async function turnOn() {
    setIsBusy(true);
    setError(null);
    try {
      const result = await turnOnNotifications(userId);
      if (result === "blocked") {
        // Android said no (or was told "don't ask again"): only the phone's settings can allow it.
        setError(s.phoneBlocks);
        return;
      }
      setState(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : s.couldNotTurnOn);
    } finally {
      setIsBusy(false);
    }
  }

  function notNow() {
    // Also hides the ordinary card: someone who just said no isn't asked again a moment later.
    localStorage.setItem(DISMISSED_KEY, "yes");
    setIsDismissed(true);
    if (showsMissed) {
      const next = afterNudgeDismissal(nudgeRecord, missed, new Date());
      storeNudgeRecord(next);
      setNudgeRecord(next);
    }
  }

  return (
    <InfoCard
      title={showsMissed ? s.missedTitle(missed.pings, missed.plans) : s.turnOnNotifications}
      // Only an error (or what was missed) shows on the card itself. No ⓘ (#300): the title says it.
      text={error ?? (showsMissed ? s.missedText : undefined)}
      primary={{ label: isBusy ? s.turningOn : s.turnOn, onPress: isBusy ? () => {} : turnOn }}
      secondary={{ label: s.notNow, onPress: notNow }}
    />
  );
}
