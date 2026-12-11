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

    // Campus mood (#283): one emoji for your day, counts for everyone.
    todaysMood: "Today's mood",
    moodCoffee: "Coffee",
    moodStudying: "Studying",
    moodExams: "Exams",
    moodTired: "Tired",
    moodParty: "Party",
    moodChilling: "Chilling",
    moodLabel: (name: string, people: number, mine: boolean) =>
      `${name}: ${people === 1 ? "1 person" : `${people} people`}${mine ? ". Your mood, tap to take it back" : ""}`,
    moodLoadError: "Couldn't load today's moods.",
    moodSaveError: "Couldn't save your mood. Check your connection and try again.",
    info5: "Pick a mood for your day: everyone sees only how many picked each one, never who.",

    // Early bird (#284), seen only by the early bird and their groups and friends.
    earlyBirdYou: "🌅 Early bird: you! First on campus today",
    earlyBird: (name: string) => `🌅 Early bird: ${name}, first on campus today`,

    // Mensa call (#285), the line on the campus card.
    mensaCallLine: (people: number, time: string) =>
      people === 1 ? `🍽️ 1 wants Mensa at ${time}` : `🍽️ ${people} want Mensa at ${time}`,
    openMensa: "Open the Mensa",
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

    todaysMood: "Stimmung heute",
    moodCoffee: "Kaffee",
    moodStudying: "Lernen",
    moodExams: "Prüfungen",
    moodTired: "Müde",
    moodParty: "Party",
    moodChilling: "Entspannt",
    moodLabel: (name, people, mine) =>
      `${name}: ${people === 1 ? "1 Person" : `${people} Leute`}${mine ? ". Deine Stimmung, tippen zum Zurücknehmen" : ""}`,
    moodLoadError: "Die Stimmungen von heute konnten nicht geladen werden.",
    moodSaveError: "Deine Stimmung konnte nicht gespeichert werden. Prüf deine Verbindung und versuch es noch mal.",
    info5: "Wähl eine Stimmung für deinen Tag: Alle sehen nur, wie viele welche gewählt haben, nie wer.",

    earlyBirdYou: "🌅 Zuerst da: du! Heute als Erstes auf dem Campus",
    earlyBird: (name) => `🌅 Zuerst da: ${name}, heute als Erstes auf dem Campus`,

    mensaCallLine: (people, time) =>
      people === 1 ? `🍽️ 1 Person will um ${time} in die Mensa` : `🍽️ ${people} wollen um ${time} in die Mensa`,
    openMensa: "Mensa öffnen",
  },
});
