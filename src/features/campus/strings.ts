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
    couldNotLoadCount: "Couldn't load the campus number.",

    // The card on the radar: "CAMPUS RIGHT NOW · 37 Campus Radar users at TUHH"
    campusRightNow: "Campus right now",
    nobodyOnCampusYet: "Nobody on campus yet",
    usersAtTuhh: (count: number) => (count === 1 ? "Campus Radar user at TUHH" : "Campus Radar users at TUHH"),
    campusRightNowLabel: (text: string) => `Campus right now: ${text}`,
    map: "Map",
    openMap: "Open the campus map",
    infoTitle: "Campus number",
    info1: "How many people using Campus Radar are at TUHH right now, not just your friends.",
    info2: "Nobody is named, and ghost mode is never counted.",
    info3: "To leave yourself out, turn off “Show me in Everyone” in Settings → Privacy.",
    info4: "At uni? Tap “I'm here” as often as you like: your avatar floats up on everyone's radar. Only the avatar, never your name, and nothing is saved.",

    // "I'm here" floats: your avatar rises on everyone's radar.
    imHere: "I'm here",
    imHereLabel: "I'm here: your avatar floats up on everyone's radar",
  },
  de: {
    showMeInEveryone: "Mich bei „Alle“ zeigen",
    everyoneOff: "Aus: Nur deine Gruppen und Freunde sehen dich.",
    couldNotLoadSetting: "Diese Einstellung konnte nicht geladen werden.",
    couldNotSave: "Speichern hat nicht geklappt.",
    loadCountError: "Die Campus-Zahl konnte nicht geladen werden. Zum Aktualisieren nach unten ziehen.",
    loadSettingError: "Diese Einstellung konnte nicht geladen werden. Prüf deine Verbindung und versuch es noch mal.",
    saveError: "Speichern hat nicht geklappt. Prüf deine Verbindung und versuch es noch mal.",
    couldNotLoadCount: "Die Campus-Zahl konnte nicht geladen werden.",

    campusRightNow: "Gerade auf dem Campus",
    nobodyOnCampusYet: "Noch niemand auf dem Campus",
    usersAtTuhh: (count) => (count === 1 ? "Person mit Campus Radar an der TUHH" : "Leute mit Campus Radar an der TUHH"),
    campusRightNowLabel: (text) => `Gerade auf dem Campus: ${text}`,
    map: "Karte",
    openMap: "Campuskarte öffnen",
    infoTitle: "Campus-Zahl",
    info1: "Wie viele Leute mit Campus Radar gerade an der TUHH sind, nicht nur deine Freunde.",
    info2: "Niemand wird genannt, und der Geistmodus wird nie mitgezählt.",
    info3: "Wenn du nicht mitgezählt werden willst, schalte „Mich bei ‚Alle‘ zeigen“ unter Einstellungen → Privatsphäre aus.",
    info4: "An der Uni? Tipp so oft du willst auf „Bin da“: Dein Avatar schwebt auf dem Radar aller nach oben. Nur der Avatar, nie dein Name, und nichts wird gespeichert.",

    imHere: "Bin da",
    imHereLabel: "Bin da: Dein Avatar schwebt auf dem Radar aller nach oben",
  },
});
