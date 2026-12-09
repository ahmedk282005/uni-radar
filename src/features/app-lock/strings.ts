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
    lockInfoTitle: "App lock",
    lockInfo1: (method: string) =>
      `When this is on, Campus Radar asks for ${method} each time you open it, and again after you've been away for a minute. Your phone's code works too.`,
    lockInfo2:
      "Your phone does the check: the app only learns whether it worked, and nothing is sent anywhere. While the app is locked it still notices when you arrive at uni, and notifications still come.",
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
    lockInfoTitle: "App-Sperre",
    lockInfo1: (method) =>
      `Wenn das an ist, fragt Campus Radar bei jedem Öffnen nach ${method}, und wieder, wenn du eine Minute weg warst. Der Code deines Handys geht auch.`,
    lockInfo2:
      "Dein Handy prüft selbst: Die App erfährt nur, ob es geklappt hat, und nichts wird verschickt. Auch gesperrt merkt die App, wenn du an der Uni ankommst, und Benachrichtigungen kommen weiter.",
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
