// When the app may switch to a newly downloaded version. Switching restarts the app's JS (a quick
// reload), so it only happens at moments when nobody is in the middle of something.

// Coming back from a permission dialog or the phone's settings also brings the app to the
// foreground; restarting it then would break that flow. A real "came back to the app" is longer.
export const MIN_AWAY_MS = 5 * 60 * 1000;
// Asking the update server on every switch between apps would be wasteful; fixes don't ship
// that often. The check expo-updates makes at every start counts too.
export const MIN_BETWEEN_CHECKS_MS = 30 * 60 * 1000;
// How long the loading screen may stay up at start while a new version may still be on its way.
// Long enough for the check and a typical download, short enough not to feel stuck on a bad
// connection; whatever arrives later is used the next time the app is opened.
export const MAX_STARTUP_WAIT_MS = 4 * 1000;
// A broken update could otherwise restart the app over and over.
export const MAX_RELOADS_PER_LAUNCH = 3;

export function isCheckDue(sinceLastCheckMs: number): boolean {
  return sinceLastCheckMs >= MIN_BETWEEN_CHECKS_MS;
}

type StartState = {
  isUpdatePending: boolean;
  isStartupProcedureRunning: boolean;
  sinceLastCheckMs: number;
  restartCount: number;
  // Opened by a link (password reset, email confirmation): a restart would handle it twice.
  isOpenedByLink: boolean;
};

// What to do while the loading screen is up: use a version that's already downloaded, wait for
// the check expo-updates is still making (or ask the server if the last answer is old), or open.
export function startupStep(state: StartState): "apply" | "look" | "open" {
  if (state.isOpenedByLink || state.restartCount >= MAX_RELOADS_PER_LAUNCH) {
    return "open";
  }
  if (state.isUpdatePending) {
    return "apply";
  }
  if (state.isStartupProcedureRunning || isCheckDue(state.sinceLastCheckMs)) {
    return "look";
  }
  return "open";
}

type ReturnState = {
  awayForMs: number;
  // A text field has focus: a restart would throw away what someone typed.
  isTyping: boolean;
  // A password-reset or email-confirmation link is being used.
  isBusy: boolean;
  // The app came back because a link was opened; it should handle that link, not restart.
  isLinkNew: boolean;
  restartCount: number;
};

// Coming back after a real break, the screen is only just appearing, so a quick restart goes
// unnoticed, unless someone was in the middle of something.
export function mayApplyOnReturn(state: ReturnState): boolean {
  return (
    state.awayForMs >= MIN_AWAY_MS &&
    !state.isTyping &&
    !state.isBusy &&
    !state.isLinkNew &&
    state.restartCount < MAX_RELOADS_PER_LAUNCH
  );
}

type BannerState = {
  // A new version is downloaded and waits for a restart.
  isUpdatePending: boolean;
  // The switch has already begun (at start, after a break or from the banner itself).
  isRestarting: boolean;
  // A password-reset or email-confirmation link is being used.
  isBusy: boolean;
  restartCount: number;
};

// Whether to offer "New version ready · Restart" (#114). The automatic switch above only happens
// at moments nobody notices; whenever a new version is ready but wasn't used at such a moment
// (slow download at start, a short break, found only after coming back), people are told instead
// of having to close and reopen the app.
export function offersRestart(state: BannerState): boolean {
  return (
    state.isUpdatePending &&
    !state.isRestarting &&
    !state.isBusy &&
    state.restartCount < MAX_RELOADS_PER_LAUNCH
  );
}
