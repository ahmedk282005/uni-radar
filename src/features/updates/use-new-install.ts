import Constants from "expo-constants";
import { useEffect, useState } from "react";
import { AppState } from "react-native";

import { PHONE_OS } from "@/lib/platform";

import { INSTALL_CHECK_EVERY_MS, INSTALL_URL, isNewerInstall, LATEST_VERSION_URL, latestFor } from "./install-version";
import { IS_ACTIVE } from "./use-app-updates";

export type NewInstall = {
  // The newest installable version, so "×" only hides the banner for this one.
  version: string;
  // Download page (Android) or TestFlight (iPhone).
  url: string;
};

// A newer app install than this phone's, or null (#264). Asks the download page at start and
// whenever the app comes back to the front, at most once an hour. Development builds
// (IS_ACTIVE false) never ask. The web stand-in (use-new-install.web.ts) never asks either.
export function useNewInstall(): NewInstall | null {
  const [latest, setLatest] = useState<string | null>(null);

  useEffect(() => {
    if (!IS_ACTIVE) {
      return;
    }
    let lastCheckAt = 0;
    let isChecking = false;
    const check = async () => {
      if (isChecking || Date.now() - lastCheckAt < INSTALL_CHECK_EVERY_MS) {
        return;
      }
      isChecking = true;
      try {
        // "no-cache": ask GitHub Pages again rather than trust a copy kept by the phone.
        const response = await fetch(LATEST_VERSION_URL, { cache: "no-cache" });
        if (response.ok) {
          setLatest(latestFor(await response.json(), PHONE_OS));
          lastCheckAt = Date.now();
        }
      } catch {
        // Offline or a broken answer: the next start or return to the app asks again.
      } finally {
        isChecking = false;
      }
    };
    check();
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        check();
      }
    });
    return () => listener.remove();
  }, []);

  // The running code's own number: an update carries the app.json it was published with, whose
  // major.minor is the installed build's (install-version.ts).
  const running = Constants.expoConfig?.version;
  if (latest === null || running === undefined || !isNewerInstall(running, latest)) {
    return null;
  }
  return { version: latest, url: INSTALL_URL[PHONE_OS] };
}
