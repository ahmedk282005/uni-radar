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

    // "I'm here" floats: your avatar rises on everyone's radar.
    imHere: "I'm here",
    imHereLabel: "I'm here: your avatar floats up on everyone's radar",
    imHereAtUniOnly: "Works when you're at uni",
    imHereEveryoneOnly: "Works when you're shown in Everyone (Settings → Privacy)",
    // The live counter under the button (owner, Dec 11): everyone's taps together.
    tapCount: (count: number, shown: string) => (count === 1 ? `${shown} tap` : `${shown} taps`),
    tapCountLabel: (shown: string, goal: string) =>
      `Everyone together has tapped “I'm here” ${shown} times. Next goal: ${goal}`,
    tapGoal: (goal: string) => `Goal ${goal}`,
    tapGoalReached: (goal: string) => `🎉 ${goal}!`,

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

    // Early bird (#284), seen only by the early bird and their groups and friends.
    earlyBirdYou: "🌅 You were here first today",
    earlyBird: (name: string) => `🌅 ${name} was here first today`,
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
    usersAtTuhh: (count) =>
      count === 1 ? "Person mit Campus Radar an der TUHH" : "Leute mit Campus Radar an der TUHH",
    campusRightNowLabel: (text) => `Gerade auf dem Campus: ${text}`,
    map: "Karte",
    openMap: "Campuskarte öffnen",

    imHere: "Bin da",
    imHereLabel: "Bin da: Dein Avatar schwebt auf dem Radar aller nach oben",
    imHereAtUniOnly: "Geht, wenn du an der Uni bist",
    imHereEveryoneOnly: "Geht, wenn du bei „Alle“ sichtbar bist (Einstellungen → Privatsphäre)",
    tapCount: (_count: number, shown: string) => `${shown}-mal`,
    tapCountLabel: (shown: string, goal: string) =>
      `Alle zusammen haben ${shown}-mal auf „Bin da“ getippt. Nächstes Ziel: ${goal}`,
    tapGoal: (goal: string) => `Ziel ${goal}`,
    tapGoalReached: (goal: string) => `🎉 ${goal}!`,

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

    earlyBirdYou: "🌅 Du warst heute als Erstes da",
    earlyBird: (name) => `🌅 ${name} war heute als Erstes da`,
  },
});
