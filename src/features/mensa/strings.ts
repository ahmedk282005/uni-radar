import { defineStrings } from "@/lib/i18n/strings";

import type { Diet } from "./menu";

// The Mensa tab (#28). The dishes themselves come in German from the Studierendenwerk and stay
// as they are.
export const mensaStrings = defineStrings({
  en: {
    // 0 = Sunday, like Date.getDay()
    weekday: (day: number) => ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][day],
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
    mensaHarburg: "Mensa Harburg",
    oldMenu: (time: string) => `Couldn't refresh the menu. This is the one from ${time}.`,
    sides: "Sides",
    unexpectedFormat: "The menu came back in an unexpected format.",
    tooSlow: "The menu took too long to load.",
    serviceAnswered: (status: number) => `The menu service answered ${status}.`,
    loadError: "Couldn't load the menu. Check your connection and pull down to try again.",
    // Dish ratings (#245)
    about4: "Tap a dish for its allergens and to rate it on the day you ate it. Everyone sees the average, nobody sees who rated what.",
    average: (average: number) => average.toFixed(1),
    ratings: (count: number) => (count === 1 ? "1 rating" : `${count} ratings`),
    noRatingsYet: "No ratings yet",
    ratingLabel: (average: string, count: number) =>
      `Rated ${average} out of 5 by ${count === 1 ? "1 person" : `${count} people`}.`,
    howWasIt: "How was it?",
    starLabel: (stars: number) => (stars === 1 ? "1 star" : `${stars} stars`),
    starHint: "Tap your stars again to take your rating back.",
    ratingsLoadError: "Couldn't load the ratings. Pull down to try again.",
    ratingSaveError: "Couldn't save your rating. Check your connection and try again.",
    tooManyRatings: "You've rated a lot of dishes today. Try again tomorrow.",
    rateOnTheDay: "You can rate it on the day it's served.",
    previousDay: "Previous day",
    nextDay: "Next day",
    dishHint: "Shows allergens and ratings",
    // Mensa call (#285): its card is gone (#294), but the radar still reads the counts until the
    // radar cleanup removes its line; then these go with mensa-call-api.ts.
    callLoadError: "Couldn't load who's going.",
    callSaveError: "Couldn't save your time. Check your connection and try again.",
  },
  de: {
    weekday: (day) => ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"][day],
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
    mensaHarburg: "Mensa Harburg",
    oldMenu: (time) => `Der Speiseplan konnte nicht aktualisiert werden. Das hier ist der von ${time}.`,
    sides: "Beilagen",
    unexpectedFormat: "Der Speiseplan kam in einem unerwarteten Format.",
    tooSlow: "Der Speiseplan hat zu lange gebraucht.",
    serviceAnswered: (status) => `Der Speiseplan-Dienst hat mit ${status} geantwortet.`,
    loadError: "Der Speiseplan konnte nicht geladen werden. Prüf deine Verbindung und zieh zum Neuladen nach unten.",
    about4:
      "Tipp auf ein Gericht für Allergene und um es an dem Tag zu bewerten, an dem du es gegessen hast. Alle sehen den Durchschnitt, niemand sieht, wer wie bewertet hat.",
    average: (average) => average.toFixed(1).replace(".", ","),
    ratings: (count) => (count === 1 ? "1 Bewertung" : `${count} Bewertungen`),
    noRatingsYet: "Noch keine Bewertungen",
    ratingLabel: (average, count) =>
      `Mit ${average} von 5 bewertet, von ${count === 1 ? "einer Person" : `${count} Personen`}.`,
    howWasIt: "Wie war's?",
    starLabel: (stars) => (stars === 1 ? "1 Stern" : `${stars} Sterne`),
    starHint: "Tipp deine Sterne noch mal an, um deine Bewertung zurückzunehmen.",
    ratingsLoadError: "Die Bewertungen konnten nicht geladen werden. Zieh zum Neuladen nach unten.",
    ratingSaveError: "Deine Bewertung konnte nicht gespeichert werden. Prüf deine Verbindung und versuch es noch mal.",
    tooManyRatings: "Du hast heute schon sehr viele Gerichte bewertet. Versuch es morgen wieder.",
    rateOnTheDay: "Bewerten kannst du es an dem Tag, an dem es das gibt.",
    previousDay: "Vorheriger Tag",
    nextDay: "Nächster Tag",
    dishHint: "Zeigt Allergene und Bewertungen",
    callLoadError: "Konnte nicht laden, wer geht.",
    callSaveError: "Deine Uhrzeit konnte nicht gespeichert werden. Prüf deine Verbindung und versuch es noch mal.",
  },
});
