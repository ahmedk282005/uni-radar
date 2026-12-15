import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { IS_WEB } from "@/lib/platform";
import { readStoredSession } from "@/lib/supabase";

import { readAppLockEnabled, useAppLockEnabled } from "./app-lock-settings";
import { isAuthenticating } from "./biometrics";
import { shouldLockOnReturn } from "./lock-rules";

type AppLock = {
  // The lock screen covers the app.
  isLocked: boolean;
  // Face ID / fingerprint passed (or the phone can't check any more): show the app.
  unlock: () => void;
};

// Whether the app lock (#241) covers the app right now. It only covers the screen: everything
// underneath (detection, notifications, the radar's data) keeps running, so unlocking shows the
// app exactly where it was.
//
// Asks on every cold start and when coming back after a minute or more in the background. It
// never asks right after typing the password, and never when nobody is signed in.
export function useAppLock(isSignedIn: boolean, isSessionLoading: boolean): AppLock {
  const isEnabled = useAppLockEnabled();
  // A cold start always asks, if someone is signed in on this phone. Read from the phone's storage
  // rather than from the session, which is still loading at this point.
  const [isLockedForNow, setIsLockedForNow] = useState(
    () => !IS_WEB && readAppLockEnabled() && readStoredSession() !== null,
  );
  // When the app went to the background, null when it hasn't since the last check.
  const leftAt = useRef<number | null>(null);

  // Signing out ends the lock: the next sign-in is with the password, which is check enough.
  // (React's way to react to a changed value during render, instead of an effect.)
  const [wasSignedIn, setWasSignedIn] = useState(isSignedIn);
  if (isSignedIn !== wasSignedIn) {
    setWasSignedIn(isSignedIn);
    if (!isSignedIn && !isSessionLoading) {
      setIsLockedForNow(false);
    }
  }

  useEffect(() => {
    if (IS_WEB) {
      return;
    }
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "background") {
        // Android's "use your PIN" screen is a separate window, so asking for the code would
        // otherwise count as leaving the app.
        if (!isAuthenticating()) {
          leftAt.current = Date.now();
        }
        return;
      }
      if (state === "active") {
        const away = leftAt.current;
        leftAt.current = null;
        if (readAppLockEnabled() && readStoredSession() !== null && shouldLockOnReturn(away, Date.now())) {
          setIsLockedForNow(true);
        }
      }
    });
    return () => subscription.remove();
  }, []);

  return {
    isLocked: !IS_WEB && isEnabled && isSignedIn && isLockedForNow,
    unlock: () => {
      leftAt.current = null;
      setIsLockedForNow(false);
    },
  };
}
