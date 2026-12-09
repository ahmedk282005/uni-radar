import { defineStrings } from "./strings";

// Words used all over the app, so each has one translation.
export const commonStrings = defineStrings({
  en: {
    somethingWentWrong: "Something went wrong.",
    tryAgainConnection: "Something went wrong. Check your connection and try again.",
    cancel: "Cancel",
    continue: "Continue",
    next: "Next",
    skip: "Skip",
    done: "Done",
    save: "Save",
    close: "Close",
    retry: "Try again",
    backToSignIn: "Back to sign in",
    email: "Email",
    emailPlaceholder: "you@example.com",
    loading: "Loading…",
    pageOf: (page: number, total: number) => `Page ${page} of ${total}`,
  },
  de: {
    somethingWentWrong: "Etwas ist schiefgelaufen.",
    tryAgainConnection: "Etwas ist schiefgelaufen. Prüf deine Verbindung und versuch es noch mal.",
    cancel: "Abbrechen",
    continue: "Weiter",
    next: "Weiter",
    skip: "Überspringen",
    done: "Fertig",
    save: "Speichern",
    close: "Schließen",
    retry: "Noch mal versuchen",
    backToSignIn: "Zurück zur Anmeldung",
    email: "E-Mail",
    emailPlaceholder: "du@beispiel.de",
    loading: "Lädt …",
    pageOf: (page, total) => `Seite ${page} von ${total}`,
  },
});
