import { defineStrings } from "@/lib/i18n/strings";

// Automatic detection: the Settings row, the radar cards and the permission screen. Names of the
// phone's own settings ("Allow all the time") are passed in, in the phone's language.
export const detectionStrings = defineStrings({
  en: {
    automaticDetection: "Automatic detection",
    phonesOnly: "Only on phones. A tablet's location is too rough, so your phone decides when you're at uni.",
    info1:
      "Your status changes by itself when you arrive at the TUHH campus and when you leave, even with the app closed.",
    info2: "Your phone only works out whether you're on campus. Your position never leaves it.",
    pausedNeedsPermission: (alwaysAllow: string) => `Paused: Campus Radar needs location access set to "${alwaysAllow}".`,
    pausedLocationOff: "Paused: your phone's location is off.",
    checkError: "Couldn't check automatic detection.",
    changeError: "Couldn't change automatic detection. Please try again.",
    startError: "Couldn't turn on automatic detection. Please try again.",
    openPhoneSettings: "Open phone settings",

    needsLocation: "Campus Radar needs location access for this. Allow it in the settings, then try again.",
    turnOnPrecise: (precise: string) => `Turn on "${precise}" for Campus Radar in the settings, then try again.`,
    chooseAlways: (alwaysAllow: string) => `Choose "${alwaysAllow}" for Campus Radar in the settings, then try again.`,

    cardTitle: "Turn on automatic detection",
    cardInfo1: "Your status changes by itself when you arrive at campus and when you leave, even with the app closed.",
    cardInfo2: "Your phone only works out whether you're on campus. No position ever leaves your phone.",
    turnOn: "Turn on",
    notNow: "Not now",
    pausedTitle: "Automatic detection is paused",
    locationOff: "Your phone's location is off.",
    locationOffTurnOn: "Your phone's location is off. Turn it on, then try again.",
    noLongerAlways: (alwaysAllow: string) => `Location access is no longer "${alwaysAllow}".`,
    fixInSettings: "Fix in Settings",

    permissionTitle: "Notice when you're on campus",
    permissionText:
      'Campus Radar can set you to "At uni" when you arrive at the TUHH campus and "Not at uni" when you leave, even when the app is closed.',
    permissionIos: (always: string, precise: string) =>
      `For this, your iPhone needs location access set to "${always}", with "${precise}" on.`,
    permissionAndroid: (alwaysAllow: string) => `For this, Android needs location access set to "${alwaysAllow}".`,
    positionStays: "Your position stays on your phone",
    positionStaysText:
      'Friends only see "At uni" or "Not at uni". The app only watches for the TUHH campus, and you can turn this off at any time.',
  },
  de: {
    automaticDetection: "Automatische Erkennung",
    phonesOnly: "Nur auf dem Handy. Der Standort eines Tablets ist zu ungenau, deshalb entscheidet dein Handy, ob du an der Uni bist.",
    info1:
      "Dein Status ändert sich von selbst, wenn du am TUHH-Campus ankommst und wenn du gehst, auch wenn die App geschlossen ist.",
    info2: "Dein Handy prüft nur, ob du auf dem Campus bist. Dein Standort verlässt es nie.",
    pausedNeedsPermission: (alwaysAllow) => `Pausiert: Campus Radar braucht Standortzugriff „${alwaysAllow}“.`,
    pausedLocationOff: "Pausiert: Der Standort deines Handys ist aus.",
    checkError: "Die automatische Erkennung konnte nicht geprüft werden.",
    changeError: "Die automatische Erkennung konnte nicht geändert werden. Bitte versuch es noch mal.",
    startError: "Die automatische Erkennung konnte nicht eingeschaltet werden. Bitte versuch es noch mal.",
    openPhoneSettings: "Handy-Einstellungen öffnen",

    needsLocation:
      "Campus Radar braucht dafür Standortzugriff. Erlaube ihn in den Einstellungen und versuch es dann noch mal.",
    turnOnPrecise: (precise) =>
      `Schalte „${precise}“ für Campus Radar in den Einstellungen ein und versuch es dann noch mal.`,
    chooseAlways: (alwaysAllow) =>
      `Wähl „${alwaysAllow}“ für Campus Radar in den Einstellungen und versuch es dann noch mal.`,

    cardTitle: "Automatische Erkennung einschalten",
    cardInfo1:
      "Dein Status ändert sich von selbst, wenn du am Campus ankommst und wenn du gehst, auch wenn die App geschlossen ist.",
    cardInfo2: "Dein Handy prüft nur, ob du auf dem Campus bist. Kein Standort verlässt dein Handy.",
    turnOn: "Einschalten",
    notNow: "Nicht jetzt",
    pausedTitle: "Automatische Erkennung pausiert",
    locationOff: "Der Standort deines Handys ist aus.",
    locationOffTurnOn: "Der Standort deines Handys ist aus. Schalte ihn ein und versuch es noch mal.",
    noLongerAlways: (alwaysAllow) => `Der Standortzugriff ist nicht mehr „${alwaysAllow}“.`,
    fixInSettings: "In den Einstellungen beheben",

    permissionTitle: "Merken, wenn du auf dem Campus bist",
    permissionText:
      "Campus Radar kann dich auf „An der Uni“ setzen, wenn du am TUHH-Campus ankommst, und auf „Nicht an der Uni“, wenn du gehst, auch wenn die App geschlossen ist.",
    permissionIos: (always, precise) =>
      `Dafür braucht dein iPhone Standortzugriff „${always}“ und „${precise}“ eingeschaltet.`,
    permissionAndroid: (alwaysAllow) => `Dafür braucht Android Standortzugriff „${alwaysAllow}“.`,
    positionStays: "Dein Standort bleibt auf deinem Handy",
    positionStaysText:
      "Deine Freunde sehen nur „An der Uni“ oder „Nicht an der Uni“. Die App achtet nur auf den TUHH-Campus, und du kannst das jederzeit ausschalten.",
  },
});
