import { methodName, pickBiometricKind, RELOCK_AFTER_MS, shouldLockOnReturn } from "./lock-rules";

describe("shouldLockOnReturn", () => {
  const leftAt = 1_000_000;

  it("doesn't lock when the app never went to the background", () => {
    expect(shouldLockOnReturn(null, leftAt)).toBe(false);
  });

  it("doesn't lock after a short trip away", () => {
    expect(shouldLockOnReturn(leftAt, leftAt + 5_000)).toBe(false);
    expect(shouldLockOnReturn(leftAt, leftAt + RELOCK_AFTER_MS - 1)).toBe(false);
  });

  it("locks after a minute or more away", () => {
    expect(shouldLockOnReturn(leftAt, leftAt + RELOCK_AFTER_MS)).toBe(true);
    expect(shouldLockOnReturn(leftAt, leftAt + 3_600_000)).toBe(true);
  });

  it("locks when the clock went backwards, since the time away is unknown", () => {
    expect(shouldLockOnReturn(leftAt, leftAt - 1)).toBe(true);
  });
});

describe("pickBiometricKind", () => {
  it("prefers face, then fingerprint, then iris", () => {
    expect(pickBiometricKind({ face: true, fingerprint: true, iris: true })).toBe("face");
    expect(pickBiometricKind({ face: false, fingerprint: true, iris: true })).toBe("fingerprint");
    expect(pickBiometricKind({ face: false, fingerprint: false, iris: true })).toBe("iris");
  });

  it("says none when the phone has nothing", () => {
    expect(pickBiometricKind({ face: false, fingerprint: false, iris: false })).toBe("none");
  });
});

describe("methodName", () => {
  it("uses Apple's names on iPhone", () => {
    expect(methodName("face", "ios")).toBe("faceId");
    expect(methodName("fingerprint", "ios")).toBe("touchId");
  });

  it("uses plain words on Android", () => {
    expect(methodName("face", "android")).toBe("face");
    expect(methodName("fingerprint", "android")).toBe("fingerprint");
    expect(methodName("iris", "android")).toBe("iris");
  });

  it("falls back to a generic name when nothing is set up", () => {
    expect(methodName("none", "ios")).toBe("generic");
    expect(methodName("none", "android")).toBe("generic");
  });
});
