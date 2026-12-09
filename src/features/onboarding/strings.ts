import { defineStrings } from "@/lib/i18n/strings";

// The welcome pages before the first sign-in.
export const onboardingStrings = defineStrings({
  en: {
    introWhoTitle: "Who's at uni right now?",
    introWhoText:
      "Campus Radar shows which of your friends are on the TUHH campus, so you know who's around for lunch, the library or a coffee.",
    introPrivacyTitle: "Your position stays on your phone",
    introPrivacyText:
      'Your phone only works out "on campus or not". Friends see "At uni", "Not at uni" or "Hidden", nothing more, and there is no history. Ghost mode hides you whenever you like.',
    introAutoTitle: "Automatic, if you want",
    introAutoTextWeb:
      "On iPhone, the Shortcuts app can change your status when you arrive and leave. Campus Radar shows you how after signing in. You can also switch your status by hand.",
    introAutoText: (alwaysAllow: string) =>
      `Turn on automatic detection and your status changes when you arrive and leave, even with the app closed. It needs location access "${alwaysAllow}". You can also switch your status by hand.`,
    createAccount: "Create account",
    haveAccount: "I already have an account",
  },
  de: {
    introWhoTitle: "Wer ist gerade an der Uni?",
    introWhoText:
      "Campus Radar zeigt, wer von deinen Leuten gerade auf dem TUHH-Campus ist. So weißt du, wer Zeit für Mensa, Bibliothek oder einen Kaffee hat.",
    introPrivacyTitle: "Dein Standort bleibt auf deinem Handy",
    introPrivacyText:
      "Dein Handy prüft nur „auf dem Campus oder nicht“. Deine Freunde sehen „An der Uni“, „Nicht an der Uni“ oder „Versteckt“, mehr nicht, und es gibt keinen Verlauf. Mit dem Geistmodus versteckst du dich, wann immer du willst.",
    introAutoTitle: "Automatisch, wenn du willst",
    introAutoTextWeb:
      "Auf dem iPhone kann die Kurzbefehle-App deinen Status ändern, wenn du ankommst und gehst. Campus Radar zeigt dir nach der Anmeldung, wie das geht. Du kannst deinen Status auch von Hand ändern.",
    introAutoText: (alwaysAllow) =>
      `Schalte die automatische Erkennung ein, dann ändert sich dein Status, wenn du ankommst und gehst, auch wenn die App geschlossen ist. Dafür braucht sie Standortzugriff „${alwaysAllow}“. Du kannst deinen Status auch von Hand ändern.`,
    createAccount: "Konto erstellen",
    haveAccount: "Ich habe schon ein Konto",
  },
});
