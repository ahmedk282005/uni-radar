import { defineStrings } from "@/lib/i18n/strings";

// "Show my building" (#27).
export const buildingStrings = defineStrings({
  en: {
    showMyBuilding: "Show my building",
    info1: "While you're at uni, friends see which campus building you're in, for example “near the Mensa (I)”.",
    info2: "Your phone works it out and only sends the building, never your position. Needs automatic detection.",
    info3: "The campus map then counts you in that building's number, without your name.",
    saveError: "Couldn't save your building. Check your connection and try again.",
    // The nudge on the radar for people with sharing off (#202).
    promptTitle: "Show friends your building",
    promptText: "So they can find you. Only the building is shared, never your position.",
    promptInfoTitle: "Why share your building?",
    promptInfo1: "Friends see where on campus you are, for example “Mensa (I)”, and can find you faster.",
    promptInfo2: "The campus map gets more accurate for everyone, without any names.",
    promptInfo3: "Your phone works it out and only sends the building letter, never your position. You can turn it off any time in Settings.",
    turnOn: "Turn on",
    notNow: "Not now",
  },
  de: {
    showMyBuilding: "Mein Gebäude zeigen",
    info1: "Während du an der Uni bist, sehen deine Freunde, in welchem Campusgebäude du bist, zum Beispiel „bei der Mensa (I)“.",
    info2: "Dein Handy rechnet es selbst aus und sendet nur das Gebäude, nie deinen Standort. Braucht die automatische Erkennung.",
    info3: "Die Campuskarte zählt dich dann bei diesem Gebäude mit, ohne deinen Namen.",
    saveError: "Dein Gebäude konnte nicht gespeichert werden. Prüf deine Verbindung und versuch es noch mal.",
    promptTitle: "Zeig Freunden dein Gebäude",
    promptText: "Dann finden sie dich leichter. Nur das Gebäude wird geteilt, nie dein Standort.",
    promptInfoTitle: "Warum das Gebäude zeigen?",
    promptInfo1: "Deine Freunde sehen, wo auf dem Campus du bist, zum Beispiel „Mensa (I)“, und finden dich schneller.",
    promptInfo2: "Die Campuskarte wird für alle genauer, ganz ohne Namen.",
    promptInfo3: "Dein Handy rechnet es selbst aus und sendet nur den Gebäudebuchstaben, nie deinen Standort. Du kannst es jederzeit in den Einstellungen ausschalten.",
    turnOn: "Einschalten",
    notNow: "Nicht jetzt",
  },
});
