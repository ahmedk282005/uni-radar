import { defineStrings } from "@/lib/i18n/strings";

import type { Diet } from "./menu";

// The Mensa tab (#28). The dishes themselves come in German from the Studierendenwerk and stay
// as they are.
export const mensaStrings = defineStrings({
  en: {
    // 0 = Sunday, like Date.getDay()
    weekday: (day: number) => ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][day],
    weekdayShort: (day: number) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][day],
    today: "Today",
    tomorrow: "Tomorrow",
    diet: (diet: Diet) => ({ vegan: "Vegan", vegetarian: "Vegetarian" })[diet],
    codes: (codes: string) => `Codes: ${codes}`,
    allergensAndLabels: "Allergens and labels",
    checkAtCounter: "Dishes can change on the day, so with an allergy, check at the counter.",
    aboutTheMenu: "About the menu",
    about1: "The Mensa Harburg at Denickestraße 22. Prices are student prices.",
    about2: "The menu comes from OpenMensa, which reads the Studierendenwerk Hamburg's website.",
    about3:
      "Codes like Mi or GlW (under “Allergens and labels”) are the Studierendenwerk's allergen and additive marks. Dishes can change on the day, so with an allergy, check at the counter.",
    noMenuNow: "No menu right now",
    noMenuNextDays: "No menu for the next days",
    loadFailed: "Couldn't load the menu. Check your connection and try again.",
    probablyClosed: "The Mensa is probably closed (weekend or holidays), or the next menu isn't out yet.",
    mensaHarburg: "Mensa Harburg · student prices",
    oldMenu: (time: string) => `Couldn't refresh the menu. This is the one from ${time}.`,
    sides: "Sides",
    unexpectedFormat: "The menu came back in an unexpected format.",
    tooSlow: "The menu took too long to load.",
    serviceAnswered: (status: number) => `The menu service answered ${status}.`,
    loadError: "Couldn't load the menu. Check your connection and pull down to try again.",
    // Dish ratings (#245)
    about4: "Stars: rate today's dishes once you've eaten. Everyone sees the average, nobody sees who rated what.",
    average: (average: number) => average.toFixed(1),
    ratings: (count: number) => (count === 1 ? "1 rating" : `${count} ratings`),
    noRatingsYet: "No ratings yet",
    lastTime: (average: string, count: number) => `Last time ${average} (${count})`,
    ratingLabel: (average: string, count: number) =>
      `Rated ${average} out of 5 by ${count === 1 ? "1 person" : `${count} people`} today.`,
    lastTimeLabel: (average: string, count: number) =>
      `Last time rated ${average} out of 5 by ${count === 1 ? "1 person" : `${count} people`}.`,
    howWasIt: "How was it?",
    starLabel: (stars: number) => (stars === 1 ? "1 star" : `${stars} stars`),
    starHint: "Tap your stars again to take your rating back.",
    ratingsLoadError: "Couldn't load the ratings. Pull down to try again.",
    ratingSaveError: "Couldn't save your rating. Check your connection and try again.",
    tooManyRatings: "You've rated a lot of dishes today. Try again tomorrow.",
    // Mensa call (#285): "I want Mensa at 12:00", counts only.
    callTitle: "Who's going to the Mensa?",
    callInfoTitle: "Mensa call",
    callInfo1: "Tap a time to say when you'd like to eat today. Tap it again to take it back.",
    callInfo2: "Everyone sees only how many picked each time, never who. It's gone tomorrow.",
    callSlotLabel: (time: string, people: number, mine: boolean) =>
      `${time}: ${people === 1 ? "1 person" : `${people} people`}${mine ? ", you too. Tap to take it back" : ""}`,
    callLoadError: "Couldn't load who's going.",
    callSaveError: "Couldn't save your time. Check your connection and try again.",
  },
  de: {
    weekday: (day) => ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"][day],
    weekdayShort: (day) => ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"][day],
    today: "Heute",
    tomorrow: "Morgen",
    diet: (diet) => ({ vegan: "Vegan", vegetarian: "Vegetarisch" })[diet],
    codes: (codes) => `Kennzeichen: ${codes}`,
    allergensAndLabels: "Allergene und Kennzeichen",
    checkAtCounter: "Gerichte können sich am Tag noch ändern. Frag bei einer Allergie an der Ausgabe nach.",
    aboutTheMenu: "Über den Speiseplan",
    about1: "Die Mensa Harburg in der Denickestraße 22. Die Preise sind Studierendenpreise.",
    about2: "Der Speiseplan kommt von OpenMensa, das die Website des Studierendenwerks Hamburg ausliest.",
    about3:
      "Kürzel wie Mi oder GlW (unter „Allergene und Kennzeichen“) sind die Allergen- und Zusatzstoff-Kennzeichen des Studierendenwerks. Gerichte können sich am Tag noch ändern. Frag bei einer Allergie an der Ausgabe nach.",
    noMenuNow: "Gerade kein Speiseplan",
    noMenuNextDays: "Kein Speiseplan für die nächsten Tage",
    loadFailed: "Der Speiseplan konnte nicht geladen werden. Prüf deine Verbindung und versuch es noch mal.",
    probablyClosed: "Die Mensa hat wahrscheinlich zu (Wochenende oder Ferien), oder der nächste Speiseplan ist noch nicht da.",
    mensaHarburg: "Mensa Harburg · Studierendenpreise",
    oldMenu: (time) => `Der Speiseplan konnte nicht aktualisiert werden. Das hier ist der von ${time}.`,
    sides: "Beilagen",
    unexpectedFormat: "Der Speiseplan kam in einem unerwarteten Format.",
    tooSlow: "Der Speiseplan hat zu lange gebraucht.",
    serviceAnswered: (status) => `Der Speiseplan-Dienst hat mit ${status} geantwortet.`,
    loadError: "Der Speiseplan konnte nicht geladen werden. Prüf deine Verbindung und zieh zum Neuladen nach unten.",
    about4:
      "Sterne: Bewerte die Gerichte von heute, wenn du gegessen hast. Alle sehen den Durchschnitt, niemand sieht, wer wie bewertet hat.",
    average: (average) => average.toFixed(1).replace(".", ","),
    ratings: (count) => (count === 1 ? "1 Bewertung" : `${count} Bewertungen`),
    noRatingsYet: "Noch keine Bewertungen",
    lastTime: (average, count) => `Letztes Mal ${average} (${count})`,
    ratingLabel: (average, count) =>
      `Heute mit ${average} von 5 bewertet, von ${count === 1 ? "einer Person" : `${count} Personen`}.`,
    lastTimeLabel: (average, count) =>
      `Letztes Mal mit ${average} von 5 bewertet, von ${count === 1 ? "einer Person" : `${count} Personen`}.`,
    howWasIt: "Wie war's?",
    starLabel: (stars) => (stars === 1 ? "1 Stern" : `${stars} Sterne`),
    starHint: "Tipp deine Sterne noch mal an, um deine Bewertung zurückzunehmen.",
    ratingsLoadError: "Die Bewertungen konnten nicht geladen werden. Zieh zum Neuladen nach unten.",
    ratingSaveError: "Deine Bewertung konnte nicht gespeichert werden. Prüf deine Verbindung und versuch es noch mal.",
    tooManyRatings: "Du hast heute schon sehr viele Gerichte bewertet. Versuch es morgen wieder.",
    callTitle: "Wer geht in die Mensa?",
    callInfoTitle: "Mensa-Aufruf",
    callInfo1: "Tipp auf eine Uhrzeit, um zu sagen, wann du heute essen willst. Noch mal tippen nimmt es zurück.",
    callInfo2: "Alle sehen nur, wie viele welche Uhrzeit gewählt haben, nie wer. Morgen ist es weg.",
    callSlotLabel: (time, people, mine) =>
      `${time}: ${people === 1 ? "1 Person" : `${people} Leute`}${mine ? ", du auch. Tippen zum Zurücknehmen" : ""}`,
    callLoadError: "Konnte nicht laden, wer geht.",
    callSaveError: "Deine Uhrzeit konnte nicht gespeichert werden. Prüf deine Verbindung und versuch es noch mal.",
  },
});
