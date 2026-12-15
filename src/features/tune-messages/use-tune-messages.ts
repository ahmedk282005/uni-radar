import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { addTuneFeed, checkTuneMessages, forgetTuneFeed, setTuneNotify, type AddResult } from "./check-tune";
import { reloadTune, useStoredTune } from "./tune-storage";

// Opening the Wallet repeats a check that's at least this old.
const MIN_AGE_ON_FOCUS_MS = 2 * 60 * 1000;

// The TUNE messages on the Wallet tab (#333): the saved ones at once, a fresh read when the tab
// opens (and on "Check now"), plus adding, the switch and removing.
export function useTuneMessages(userId: string) {
  const stored = useStoredTune(userId);
  const [isChecking, setIsChecking] = useState(false);

  useFocusEffect(
    useCallback(() => {
      reloadTune();
      void checkTuneMessages(MIN_AGE_ON_FOCUS_MS);
    }, []),
  );

  // "Check now" shows a spinner; the quiet checks above don't.
  const checkNow = useCallback(async () => {
    setIsChecking(true);
    await checkTuneMessages(0);
    setIsChecking(false);
  }, []);

  const add = useCallback((input: string): Promise<AddResult> => addTuneFeed(userId, input), [userId]);

  return { stored, isChecking, add, checkNow, setNotify: setTuneNotify, remove: forgetTuneFeed };
}
