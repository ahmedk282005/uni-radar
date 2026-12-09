import { useEffect, useState } from "react";

import { haptic } from "@/lib/haptics";
import { showMessage } from "@/lib/dialogs";

import { bellState, type BellState } from "./arrival-alerts";
import { fetchBells, setBell } from "./arrival-alerts-api";
import { PUSH_SUPPORTED, readNotificationsState, turnOnNotifications } from "./push-registration";
import { strings } from "@/lib/i18n/strings";
import { notificationStrings } from "./strings";

type Bells = { allows: Set<string>; following: Set<string> };

export type ArrivalBells = {
  // null: no bell (still loading, couldn't load, or the web version, which gets no notifications).
  stateFor: (friendId: string) => BellState | null;
  busyId: string | null;
  press: (friend: { id: string; name: string }) => void;
};

// The bells next to friends on a group page (#25) and in the Friends list (#98): "Tell me when
// Lena arrives". `peopleKey` changes when the people shown change (a new friend on the Groups tab,
// which stays open), so their bells are loaded again.
export function useArrivalBells(myId: string | null, peopleKey = ""): ArrivalBells {
  const [bells, setBells] = useState<Bells | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!PUSH_SUPPORTED || myId === null) {
      return;
    }
    // A failed load just shows no bells; the next visit to the page tries again.
    fetchBells(myId)
      .then(setBells)
      .catch(() => setBells(null));
  }, [myId, peopleKey]);

  function stateFor(friendId: string): BellState | null {
    if (bells === null || friendId === myId) {
      return null;
    }
    return bellState(bells.allows.has(friendId), bells.following.has(friendId));
  }

  // Notifications must be on for this phone, or following does nothing: one tap turns them on.
  async function notificationsReady(userId: string): Promise<boolean> {
    const state = await readNotificationsState(userId);
    const now = state === "off" ? await turnOnNotifications(userId) : state;
    if (now !== "on") {
      showMessage(
        strings(notificationStrings).blockedTitle,
        strings(notificationStrings).blockedText,
      );
      return false;
    }
    return true;
  }

  async function toggle(friend: { id: string; name: string }, state: BellState, userId: string) {
    setBusyId(friend.id);
    try {
      const wanted = state === "off";
      if (wanted && !(await notificationsReady(userId))) {
        return;
      }
      await setBell(friend.id, wanted);
      haptic(wanted ? "success" : "tap");
      setBells((current) => {
        if (current === null) return current;
        const following = new Set(current.following);
        if (wanted) following.add(friend.id);
        else following.delete(friend.id);
        return { ...current, following };
      });
    } catch (e) {
      haptic("error");
      showMessage(strings(notificationStrings).couldNotSaveTitle, e instanceof Error ? e.message : strings(notificationStrings).pleaseTryAgain);
    } finally {
      setBusyId(null);
    }
  }

  function press(friend: { id: string; name: string }) {
    const state = stateFor(friend.id);
    if (state === null || myId === null || busyId !== null) {
      return;
    }
    if (state === "not-allowed") {
      // Same words whether their switch is off or they keep this person out (never "blocked").
      showMessage(
        strings(notificationStrings).notTurnedOnTitle(friend.name),
        strings(notificationStrings).notTurnedOnText(friend.name),
      );
      return;
    }
    toggle(friend, state, myId);
  }

  return { stateFor, busyId, press };
}
