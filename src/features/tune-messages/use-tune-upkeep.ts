import { useEffect } from "react";
import { AppState } from "react-native";

import { checkTuneMessages, keepTuneChecks } from "./check-tune";
import { reloadTune } from "./tune-storage";

// When the app opens or comes back, a check this old or older is repeated: often enough to catch
// news soon after, rarely enough not to ask TUNE every time someone switches apps.
const MIN_AGE_ON_OPEN_MS = 10 * 60 * 1000;

// Keeps TUNE messages (#333) going while someone is signed in: on app start and every return to
// the app, it picks up what a background check saved, checks TUNE again (a notification follows
// for anything new, wherever the app is) and makes sure the background check matches the switch.
// `userId` is undefined while that isn't known yet: nothing happens until it is.
export function useTuneUpkeep(userId: string | null | undefined): void {
  useEffect(() => {
    if (userId === undefined) return;
    function refresh(): void {
      reloadTune();
      void keepTuneChecks(userId ?? null);
      if (userId !== null) void checkTuneMessages(MIN_AGE_ON_OPEN_MS);
    }
    refresh();
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => listener.remove();
  }, [userId]);
}
