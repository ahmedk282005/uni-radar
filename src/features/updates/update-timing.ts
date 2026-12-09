// When the app may switch to a newly downloaded version. Switching restarts the app's JS (a quick
// reload), so it only happens at moments when nobody is in the middle of something.

// Coming back from a permission dialog or the phone's settings also brings the app to the
// foreground; restarting it then would break that flow. A real "came back to the app" is longer.
export const MIN_AWAY_MS = 5 * 60 * 1000;
// A check is one small request to the update server, so the app asks often enough that a new
// version shows up within minutes while someone is using it (#143): every time it comes back to
// the front, when it's left, and every few minutes while it's open. Never twice within a minute,
// so quickly switching between apps doesn't ask each time. The check expo-updates makes at every
// start counts too.
export const MIN_BETWEEN_CHECKS_MS = 60 * 1000;
// How often the app asks while it stays open in front of someone.
export const CHECK_WHILE_OPEN_EVERY_MS = 5 * 60 * 1000;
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
  // The app is open in front of someone and has decided not to switch by itself right now. False
  // while the loading screen is up at start and from leaving the app until it's back: at those
  // moments the app may still switch silently, and the banner would only flash before it (#143).
  isSettled: boolean;
  restartCount: number;
};

// Whether to offer "New version ready · Restart" (#114). The automatic switch above only happens
// at moments nobody notices; whenever a new version is ready but wasn't used at such a moment
// (slow download at start, a short break, found while the app is open or just after coming back),
// people are told instead of having to close and reopen the app.
export function offersRestart(state: BannerState): boolean {
  return (
    state.isUpdatePending &&
    !state.isRestarting &&
    !state.isBusy &&
    state.isSettled &&
    state.restartCount < MAX_RELOADS_PER_LAUNCH
  );
}
