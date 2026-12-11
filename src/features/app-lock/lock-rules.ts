// Rules of the app lock (#241): when it asks again and what the switch is called. Pure, so
// they are tested without a phone.

// Coming back within a minute doesn't ask again: a quick look at a message, the share sheet or
// Android's folder picker ("Download my data") shouldn't mean unlocking twice. Owner's pick
// (Dec 9, 2026) over "every time".
export const RELOCK_AFTER_MS = 60_000;

// `leftAt`: when the app went to the background (Date.now()), null if it hasn't since the last
// unlock. A clock that went backwards (changed by hand) counts as "long enough": we can't tell
// how long the app was away, and asking once too often is the safe side.
export function shouldLockOnReturn(leftAt: number | null, now: number): boolean {
  if (leftAt === null) {
    return false;
  }
  return now < leftAt || now - leftAt >= RELOCK_AFTER_MS;
}

// What the phone offers, in the order the switch's name prefers them.
export type BiometricKind = "face" | "fingerprint" | "iris" | "none";

// Phones can have more than one (some Androids have face and fingerprint): the name follows
// Face ID first because that's what iPhones have, then fingerprint, the usual on Android.
export function pickBiometricKind(available: { face: boolean; fingerprint: boolean; iris: boolean }): BiometricKind {
  if (available.face) {
    return "face";
  }
  if (available.fingerprint) {
    return "fingerprint";
  }
  if (available.iris) {
    return "iris";
  }
  return "none";
}

// How the phone calls it, so the switch says what people see in their phone's settings: Apple's
// names on iPhone, plain words on Android (whose makers all name face unlock differently).
// "generic" when the phone has none set up (any more).
export type MethodName = "faceId" | "touchId" | "face" | "fingerprint" | "iris" | "generic";

export function methodName(kind: BiometricKind, os: "ios" | "android"): MethodName {
  switch (kind) {
    case "face":
      return os === "ios" ? "faceId" : "face";
    case "fingerprint":
      return os === "ios" ? "touchId" : "fingerprint";
    case "iris":
      return "iris";
    case "none":
      return "generic";
  }
}
