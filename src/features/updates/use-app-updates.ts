import * as Linking from "expo-linking";
import * as Updates from "expo-updates";
import { useEffect, useRef, useState } from "react";
import { AppState, TextInput } from "react-native";

import { IS_WEB } from "@/lib/platform";
import { useTheme } from "@/theme/ThemeProvider";
import type { ThemeColors } from "@/theme/colors";

import { isCheckDue, mayApplyOnReturn, MAX_STARTUP_WAIT_MS, startupStep } from "./update-timing";

// Off in development builds (they load JS from Metro) and in lab builds. The web version always
// loads the newest files from GitHub Pages, so it has nothing to switch to.
export const IS_ACTIVE = Updates.isEnabled && !IS_WEB;

// When this copy of the JS began: a cold start, a start in the background (a geofence event) or
// the restart into a new version. Stands in for "last check" until there has been one.
const JS_STARTED_AT = Date.now();

// expo-updates on its own downloads a new version at start but only shows it at the start after
// that, so testers had to open the app twice (and Android rarely ends an app, so "twice" could
// take days). This switches to a new version at moments when nobody is in the middle of
// something:
// - opening the app: the loading screen stays up a few seconds at most while the start-up check
//   runs, and a new version that arrives in that time is used before anything is shown;
// - leaving the app: look for a new version in the background, ready for when they come back;
// - coming back after a while: switch at once if a new version is ready (the screen is only just
//   appearing), otherwise look for one for next time.
// `isBusy`: a password-reset or email-confirmation link is being used, never restart then.
// Returns true while the loading screen should stay up.
export function useAppUpdates(isBusy: boolean): boolean {
  const { colors } = useTheme();
  const { isUpdatePending, isStartupProcedureRunning, lastCheckForUpdateTimeSinceRestart, restartCount } =
    Updates.useUpdates();
  const [isOpening, setIsOpening] = useState(IS_ACTIVE);

  // The effects below act at moments (start, leaving, coming back), not on every change, so they
  // read the newest values from here instead of re-running.
  const current = {
    isUpdatePending,
    isStartupProcedureRunning,
    lastCheckAt: lastCheckForUpdateTimeSinceRestart?.getTime() ?? JS_STARTED_AT,
    restartCount,
    isBusy,
    colors,
  };
  const latest = useRef(current);
  useEffect(() => {
    latest.current = current;
  });

  // Opening the app.
  useEffect(() => {
    if (!IS_ACTIVE) {
      return;
    }
    let isStillOpening = true;
    const open = () => {
      if (isStillOpening) {
        isStillOpening = false;
        setIsOpening(false);
      }
    };
    // Whatever happens, the app shows up after a few seconds; a slow download is used next time.
    const timer = setTimeout(open, MAX_STARTUP_WAIT_MS);

    const state = latest.current;
    const step = startupStep({
      isUpdatePending: state.isUpdatePending,
      isStartupProcedureRunning: state.isStartupProcedureRunning,
      sinceLastCheckMs: Date.now() - state.lastCheckAt,
      restartCount: state.restartCount,
      isOpenedByLink: Linking.getLinkingURL() !== null,
    });
    // While expo-updates' own start-up check is still running, asking again simply waits for it
    // (it runs one update task at a time) and then reports what it found.
    const isNewVersionReady =
      step === "apply" ? Promise.resolve(true) : step === "look" ? downloadNewVersion() : Promise.resolve(false);
    isNewVersionReady.then(async (isReady) => {
      if (isReady && isStillOpening && (await switchToNewVersion(latest.current.colors))) {
        return;
      }
      open();
    });
    return () => clearTimeout(timer);
  }, []);

  // Leaving and coming back.
  useEffect(() => {
    if (!IS_ACTIVE) {
      return;
    }
    let wentAwayAt: number | null = null;
    let linkWhenLeaving: string | null = null;
    const listener = AppState.addEventListener("change", (appState) => {
      const now = Date.now();
      if (appState === "background") {
        wentAwayAt = now;
        linkWhenLeaving = Linking.getLinkingURL();
        if (isCheckDue(now - latest.current.lastCheckAt)) {
          downloadNewVersion();
        }
        return;
      }
      if (appState !== "active" || wentAwayAt === null) {
        return;
      }
      const awayForMs = now - wentAwayAt;
      wentAwayAt = null;
      const state = latest.current;
      if (state.isUpdatePending) {
        const mayApply = mayApplyOnReturn({
          awayForMs,
          isTyping: TextInput.State.currentlyFocusedInput() != null,
          isBusy: state.isBusy,
          // Android hands a link to the app before it comes back, so it's already known here.
          isLinkNew: Linking.getLinkingURL() !== linkWhenLeaving,
          restartCount: state.restartCount,
        });
        if (mayApply) {
          switchToNewVersion(state.colors);
        }
        return;
      }
      // Ready for the next time the app is opened or comes back; switching now, while they may
      // already be tapping around, could interrupt them.
      if (isCheckDue(now - state.lastCheckAt)) {
        downloadNewVersion();
      }
    });
    return () => listener.remove();
  }, []);

  return isOpening;
}

// One question to the update server at a time, however many moments ask for it.
let download: Promise<boolean> | null = null;

// Resolves to true when a version other than the running one is downloaded and ready.
function downloadNewVersion(): Promise<boolean> {
  download ??= (async () => {
    try {
      const check = await Updates.checkForUpdateAsync();
      if (!check.isAvailable) {
        return false;
      }
      const result = await Updates.fetchUpdateAsync();
      return result.isNew || result.isRollBackToEmbedded;
    } catch {
      // Offline or the update server is unreachable: the next start or return tries again.
      return false;
    } finally {
      download = null;
    }
  })();
  return download;
}

// Restarts the JS with the new version. Resolves to false if the restart couldn't start.
// Also what the "Restart" button of the update banner does.
export async function switchToNewVersion(colors: ThemeColors): Promise<boolean> {
  // The phone remembers the last link that opened the app, even across this restart. Every link
  // has been dealt with by now (we never restart while one is new or in use), so forget it, or
  // the new version would open an old password-reset link again.
  Linking.clearInitialURL();
  try {
    // The screen in between has the loading screen's colours, so switching looks like the app
    // still loading (and doesn't flash white in dark mode).
    await Updates.reloadAsync({
      reloadScreenOptions: {
        backgroundColor: colors.background,
        spinner: { enabled: true, color: colors.primary, size: "large" },
      },
    });
    return true;
  } catch {
    return false;
  }
}
