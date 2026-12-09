import {
  isCheckDue,
  mayApplyOnReturn,
  MAX_RELOADS_PER_LAUNCH,
  MIN_AWAY_MS,
  MIN_BETWEEN_CHECKS_MS,
  offersRestart,
  startupStep,
} from "./update-timing";

describe("isCheckDue", () => {
  it("asks the server again once the last answer is old enough", () => {
    expect(isCheckDue(MIN_BETWEEN_CHECKS_MS)).toBe(true);
  });

  it("doesn't ask again soon after the last check", () => {
    expect(isCheckDue(20 * 1000)).toBe(false);
  });
});

describe("startupStep", () => {
  const fresh = {
    isUpdatePending: false,
    isStartupProcedureRunning: false,
    sinceLastCheckMs: 1000,
    restartCount: 0,
    isOpenedByLink: false,
  };

  it("uses a version that's already downloaded", () => {
    expect(startupStep({ ...fresh, isUpdatePending: true })).toBe("apply");
  });

  it("waits for the start-up check that's still running", () => {
    expect(startupStep({ ...fresh, isStartupProcedureRunning: true })).toBe("look");
  });

  it("asks the server when the app ran in the background for a while before opening", () => {
    expect(startupStep({ ...fresh, sinceLastCheckMs: MIN_BETWEEN_CHECKS_MS })).toBe("look");
  });

  it("opens straight away when the last check just said there's nothing new", () => {
    expect(startupStep(fresh)).toBe("open");
  });

  it("never restarts under a link that opened the app", () => {
    expect(startupStep({ ...fresh, isUpdatePending: true, isOpenedByLink: true })).toBe("open");
  });

  it("stops restarting after a few restarts in a row", () => {
    expect(startupStep({ ...fresh, isUpdatePending: true, restartCount: MAX_RELOADS_PER_LAUNCH })).toBe(
      "open",
    );
  });
});

describe("mayApplyOnReturn", () => {
  const back = {
    awayForMs: MIN_AWAY_MS,
    isTyping: false,
    isBusy: false,
    isLinkNew: false,
    restartCount: 0,
  };

  it("switches when someone comes back after a real break", () => {
    expect(mayApplyOnReturn(back)).toBe(true);
  });

  it("doesn't switch after a short trip to a permission dialog or settings", () => {
    expect(mayApplyOnReturn({ ...back, awayForMs: 30 * 1000 })).toBe(false);
  });

  it("doesn't throw away what someone is typing", () => {
    expect(mayApplyOnReturn({ ...back, isTyping: true })).toBe(false);
  });

  it("doesn't interrupt a password reset or email confirmation", () => {
    expect(mayApplyOnReturn({ ...back, isBusy: true })).toBe(false);
  });

  it("lets a link that brought the app back be handled first", () => {
    expect(mayApplyOnReturn({ ...back, isLinkNew: true })).toBe(false);
  });

  it("stops restarting after a few restarts in a row", () => {
    expect(mayApplyOnReturn({ ...back, restartCount: MAX_RELOADS_PER_LAUNCH })).toBe(false);
  });
});

describe("offersRestart", () => {
  const ready = { isUpdatePending: true, isRestarting: false, isBusy: false, isSettled: true, restartCount: 0 };

  it("offers a restart as soon as a new version is downloaded", () => {
    expect(offersRestart(ready)).toBe(true);
  });

  it("says nothing while the running version is the newest", () => {
    expect(offersRestart({ ...ready, isUpdatePending: false })).toBe(false);
  });

  it("disappears once the switch has begun", () => {
    expect(offersRestart({ ...ready, isRestarting: true })).toBe(false);
  });

  it("doesn't offer to interrupt a password reset or email confirmation", () => {
    expect(offersRestart({ ...ready, isBusy: true })).toBe(false);
  });

  it("waits while the app may still switch by itself, so it doesn't just flash before that", () => {
    expect(offersRestart({ ...ready, isSettled: false })).toBe(false);
  });

  it("stops offering after a few restarts in a row", () => {
    expect(offersRestart({ ...ready, restartCount: MAX_RELOADS_PER_LAUNCH })).toBe(false);
  });
});
