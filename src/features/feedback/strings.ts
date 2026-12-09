import { defineStrings } from "@/lib/i18n/strings";

export const feedbackStrings = defineStrings({
  en: {
    inBeta: "Campus Radar is in beta",
    sendFeedback: "Send feedback",
    sendFeedbackSubtitle: "Bugs, ideas, features you'd like, anything that confused you: it all helps.",
    yourFeedback: "Your feedback",
    placeholder: "e.g. It said I'm not at uni while I was in the library",
    sendAnonymously: "Send anonymously",
    anonymousNote:
      "You're beta testers, I know who you are anyway 😄 Don't be shy: with your name I can ask follow-up questions.",
    sendWithName: "Send with my name",
    thankYou: "Thank you!",
    gotItAnonymous: "Got it. Every message is read, and this one will help make Campus Radar better.",
    gotItNamed: "Got it. Every message is read, and I might come back to you with a question.",
    couldNotSend: "Couldn't send your feedback.",
    sendError: "Couldn't send your feedback. Check your connection and try again.",
    writeSomething: "Write something first.",
    tooLong: (max: number) => `That's a bit long: at most ${max} characters.`,
  },
  de: {
    inBeta: "Campus Radar ist in der Beta",
    sendFeedback: "Feedback senden",
    sendFeedbackSubtitle: "Fehler, Ideen, Wünsche, alles, was dich verwirrt hat: Alles hilft.",
    yourFeedback: "Dein Feedback",
    placeholder: "z. B. Es hieß, ich sei nicht an der Uni, obwohl ich in der Bibliothek war",
    sendAnonymously: "Anonym senden",
    anonymousNote:
      "Ihr seid Betatester, ich weiß sowieso, wer ihr seid 😄 Trau dich: Mit deinem Namen kann ich nachfragen.",
    sendWithName: "Mit meinem Namen senden",
    thankYou: "Danke!",
    gotItAnonymous: "Angekommen. Jede Nachricht wird gelesen, und diese hilft, Campus Radar besser zu machen.",
    gotItNamed: "Angekommen. Jede Nachricht wird gelesen, und vielleicht melde ich mich mit einer Frage bei dir.",
    couldNotSend: "Dein Feedback konnte nicht gesendet werden.",
    sendError: "Dein Feedback konnte nicht gesendet werden. Prüf deine Verbindung und versuch es noch mal.",
    writeSomething: "Schreib zuerst etwas.",
    tooLong: (max) => `Das ist etwas lang: höchstens ${max} Zeichen.`,
  },
});
