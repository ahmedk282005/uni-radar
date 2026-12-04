import { useEffect } from "react";
import { AppState } from "react-native";

import { IS_WEB } from "@/lib/platform";
import { supabase } from "@/lib/supabase";

import { keepDetectionRunning } from "./campus-detection";

// While someone is signed in: whenever the app is opened or comes back to the foreground,
// re-check where the phone is and retry anything not yet saved (see keepDetectionRunning).
// Also when the login gets refreshed: after a time offline that's the first sign the server
// is reachable again, so a status that couldn't be saved goes out right away.
export function useDetectionUpkeep(isSignedIn: boolean): void {
  useEffect(() => {
    // The web version has no geofencing (iPhones use Shortcuts links instead).
    if (!isSignedIn || IS_WEB) {
      return;
    }
    keepDetectionRunning("app opened");
    const appStateListener = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        keepDetectionRunning("app opened");
      }
    });
    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "TOKEN_REFRESHED") {
        // Not awaited inside the auth callback: supabase-js waits for its callbacks, and the
        // sync itself asks supabase-js for the session.
        setTimeout(() => keepDetectionRunning("app opened"), 0);
      }
    });
    return () => {
      appStateListener.remove();
      authListener.subscription.unsubscribe();
    };
  }, [isSignedIn]);
}
