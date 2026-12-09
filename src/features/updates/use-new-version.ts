import * as Updates from "expo-updates";

import { useTheme } from "@/theme/ThemeProvider";

import { offersRestart } from "./update-timing";
import { IS_ACTIVE, switchToNewVersion } from "./use-app-updates";

export type NewVersion = {
  // Tells this new version from a later one, so "Later" only hides the banner for this one.
  id: string;
  // Switches to the new version. Resolves to false if that couldn't start.
  restart: () => Promise<boolean>;
};

// A new version that is downloaded and waits for a restart, or null (#114). The automatic switch
// in use-app-updates.ts doesn't always get to use it (a slow download at start, a short break,
// a version found only after coming back), and then the update banner offers the restart.
// `isBusy`: a password-reset or email-confirmation link is being used, never offer it then.
// `isSettled`: from useAppUpdates, false while the app may still switch by itself (#143).
// The web version has its own (use-new-version.web.ts): it has no expo-updates.
export function useNewVersion(isBusy: boolean, isSettled: boolean): NewVersion | null {
  const { colors } = useTheme();
  const { isUpdatePending, isRestarting, downloadedUpdate, restartCount } = Updates.useUpdates();
  if (!IS_ACTIVE || !offersRestart({ isUpdatePending, isRestarting, isBusy, isSettled, restartCount })) {
    return null;
  }
  return {
    // A roll-back to the version inside the APK has no id of its own.
    id: downloadedUpdate?.updateId ?? "rollback",
    restart: () => switchToNewVersion(colors),
  };
}
