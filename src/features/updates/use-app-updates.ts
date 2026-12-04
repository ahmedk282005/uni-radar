import * as Updates from "expo-updates";
import { useEffect } from "react";
import { AppState } from "react-native";

import { shouldCheckForUpdate } from "./update-timing";

// expo-updates on its own only downloads a new version when the app starts and applies it at the
// start after that. Android rarely ends the app, so testers could stay on an old version for
// days. This also checks when the app comes back after a while, and switches to the new version
// right away (a quick reload while the screen is just appearing).
export function useAppUpdates(): void {
  useEffect(() => {
    // Off in development builds (they load JS from Metro) and in lab builds.
    if (!Updates.isEnabled) {
      return;
    }
    let wentAwayAt: number | null = null;
    let lastCheckAt = Date.now();
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "background") {
        wentAwayAt = Date.now();
        return;
      }
      if (state !== "active" || wentAwayAt === null) {
        return;
      }
      const now = Date.now();
      const awayFor = now - wentAwayAt;
      wentAwayAt = null;
      if (shouldCheckForUpdate(awayFor, now - lastCheckAt)) {
        lastCheckAt = now;
        loadNewVersion();
      }
    });
    return () => listener.remove();
  }, []);
}

async function loadNewVersion(): Promise<void> {
  try {
    const check = await Updates.checkForUpdateAsync();
    if (!check.isAvailable) {
      return;
    }
    const result = await Updates.fetchUpdateAsync();
    if (result.isNew) {
      await Updates.reloadAsync();
    }
  } catch {
    // Offline or the update server is unreachable: the next return to the app tries again.
  }
}
