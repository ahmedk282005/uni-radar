import { defineStrings } from "@/lib/i18n/strings";

import type { MethodName } from "./lock-rules";

// The optional app lock with Face ID / fingerprint (#241).
export const appLockStrings = defineStrings({
  en: {
    // How the phone calls it (see methodName in lock-rules.ts).
    methodFaceId: "Face ID",
    methodTouchId: "Touch ID",
    methodFace: "your face",
    methodFingerprint: "your fingerprint",
    methodIris: "an iris scan",
    methodGeneric: "Face ID or fingerprint",

    // Settings → Privacy
    lockWith: (method: string) => `Lock with ${method}`,
    notSetUp: "Not set up on this phone, so the app isn't locked.",
    // Shown by the phone in its Face ID / fingerprint prompt.
    turnOnPrompt: "Turn on the app lock",
    couldNotTurnOn: "That didn't work, so the lock stays off. Please try again.",

    // The lock screen
    lockedTitle: "Campus Radar is locked",
    lockedText: "Unlock it to see who's at uni.",
    unlockWith: (method: string) => `Unlock with ${method}`,
    unlockPrompt: "Unlock Campus Radar",
    tooManyTries: "Too many tries. Unlock your phone with its code, then try again.",
    couldNotUnlock: "That didn't work. Please try again.",
  },
  de: {
    methodFaceId: "Face ID",
    methodTouchId: "Touch ID",
    methodFace: "deinem Gesicht",
    methodFingerprint: "deinem Fingerabdruck",
    methodIris: "Iris-Scan",
    methodGeneric: "Face ID oder Fingerabdruck",

    lockWith: (method) => `Mit ${method} sperren`,
    notSetUp: "Auf diesem Handy nicht eingerichtet, die App ist also nicht gesperrt.",
    turnOnPrompt: "App-Sperre einschalten",
    couldNotTurnOn: "Hat nicht geklappt, die Sperre bleibt aus. Bitte versuch es noch mal.",

    lockedTitle: "Campus Radar ist gesperrt",
    lockedText: "Entsperre die App, um zu sehen, wer an der Uni ist.",
    unlockWith: (method) => `Mit ${method} entsperren`,
    unlockPrompt: "Campus Radar entsperren",
    tooManyTries: "Zu viele Versuche. Entsperre dein Handy mit seinem Code und versuch es dann noch mal.",
    couldNotUnlock: "Hat nicht geklappt. Bitte versuch es noch mal.",
  },
});

type AppLockTexts = (typeof appLockStrings)["en"];

// The method's words in the current language, for the texts above.
export function methodWords(s: AppLockTexts, name: MethodName): string {
  switch (name) {
    case "faceId":
      return s.methodFaceId;
    case "touchId":
      return s.methodTouchId;
    case "face":
      return s.methodFace;
    case "fingerprint":
      return s.methodFingerprint;
    case "iris":
      return s.methodIris;
    case "generic":
      return s.methodGeneric;
  }
}
