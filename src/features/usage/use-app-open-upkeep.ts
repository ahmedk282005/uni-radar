import { useEffect, useRef } from "react";
import { AppState } from "react-native";

import { shouldNoteOpen, localDayKey, type NotedOpen } from "./app-open";
import { noteAppOpen } from "./usage-api";

// Tells the server once a day that the app was opened, for the usage numbers (#175): at start
// and whenever the app comes back to the front. Only while it's really in front: a start in the
// background (detection, a notification button) isn't someone using the app. Remembered only
// while the app runs, nothing is stored on the phone for it. Failures are ignored; the next
// time the app comes to the front tries again.
export function useAppOpenUpkeep(userId: string | null): void {
  const lastNoted = useRef<NotedOpen | null>(null);

  useEffect(() => {
    if (userId === null) {
      return;
    }
    const note = () => {
      const now = new Date();
      if (AppState.currentState !== "active" || !shouldNoteOpen(lastNoted.current, userId, now)) {
        return;
      }
      const noted: NotedOpen = { userId, day: localDayKey(now) };
      lastNoted.current = noted;
      noteAppOpen().catch(() => {
        if (lastNoted.current === noted) {
          lastNoted.current = null;
        }
      });
    };
    note();
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        note();
      }
    });
    return () => listener.remove();
  }, [userId]);
}
