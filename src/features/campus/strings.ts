import { defineStrings } from "@/lib/i18n/strings";

// The campus number (#100) and its Settings row.
export const campusStrings = defineStrings({
  en: {
    showMeInEveryone: "Show me in Everyone",
    everyoneOff: "Off: only your groups and friends see you.",
    couldNotLoadSetting: "Couldn't load this setting.",
    couldNotSave: "Couldn't save.",
    loadCountError: "Couldn't load the campus number. Pull down to try again.",
    loadSettingError: "Couldn't load this setting. Check your connection and try again.",
    saveError: "Couldn't save. Check your connection and try again.",
  },
  de: {
    showMeInEveryone: "Mich bei „Alle“ zeigen",
    everyoneOff: "Aus: Nur deine Gruppen und Freunde sehen dich.",
    couldNotLoadSetting: "Diese Einstellung konnte nicht geladen werden.",
    couldNotSave: "Speichern hat nicht geklappt.",
    loadCountError: "Die Campus-Zahl konnte nicht geladen werden. Zum Aktualisieren nach unten ziehen.",
    loadSettingError: "Diese Einstellung konnte nicht geladen werden. Prüf deine Verbindung und versuch es noch mal.",
    saveError: "Speichern hat nicht geklappt. Prüf deine Verbindung und versuch es noch mal.",
  },
});
