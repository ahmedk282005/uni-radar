import { defineStrings } from "@/lib/i18n/strings";

// The Settings tab and its own rows (other features' rows keep their texts with them).
export const settingsStrings = defineStrings({
  en: {
    sectionPrivacy: "Privacy",
    sectionNotifications: "Notifications",
    sectionLocation: "Location",
    sectionLook: "Look",
    sectionProfile: "Profile",
    sectionAccount: "Account",
    sectionFeedback: "Feedback",
    sectionAbout: "About",

    appearance: "Appearance",
    appearanceSystem: "System",
    appearanceLight: "Light",
    appearanceDark: "Dark",
    language: "Language",
    languageSystem: "Phone",

    ghostMode: "Ghost mode",
    ghostModeInfo1:
      'Hides you from everyone, your groups and your friends: they see "Hidden" instead of your status, until you turn it off.',
    ghostModeInfo2: "While it's on, nothing about you is sent.",
    couldNotLoadGhostMode: "Couldn't load ghost mode.",
    couldNotChangeGhostMode: "Couldn't change ghost mode.",
    changeGhostModeError: "Couldn't change ghost mode. Check your connection and try again.",

    privacyPolicy: "Privacy policy",
    privacyPolicyText: "What Campus Radar stores, who sees it, your rights.",
    opensInBrowser: "Opens in the browser",
    couldNotOpenPage: "Couldn't open the page",

    yourName: "Your name",
    saved: "Saved.",
    couldNotLoadName: "Couldn't load your name.",
    couldNotSaveName: "Couldn't save your name.",
    loadNameError: "Couldn't load your name. Check your connection and try again.",
    saveNameError: "Couldn't save your name. Check your connection and try again.",

    signOut: "Sign out",
    couldNotSignOut: "Couldn't sign out",
    pleaseTryAgain: "Please try again.",

    downloadData: "Download my data",
    downloadDataText: "A file with everything Campus Radar's server keeps about you.",
    downloadDataInfo1:
      "Your account, name, status, groups, friends, plans, arrival notifications, pings and feedback, as one JSON file you can open in any text editor.",
    downloadDataInfo2:
      "Not in it: where exactly you are and your wallet. They never leave this phone, so the server doesn't have them.",
    downloadDataSavedTitle: "Saved",
    downloadDataSaved: (fileName: string) => `${fileName} is in the folder you picked.`,
    couldNotDownloadData: "Couldn't download your data.",
    downloadDataError: "Couldn't load your data. Check your connection and try again.",

    deleteAccount: "Delete account",
    deleteAccountTitle: "Delete your account?",
    deleteAccountMessage:
      "Your name, your status and your group memberships are deleted for good. Groups where you're the only member are deleted too, and so is the wallet on this phone. This can't be undone.",
    delete: "Delete",
    couldNotDeleteAccount: "Couldn't delete your account.",
    deleteAccountError: "Couldn't delete your account. Check your connection and try again.",

    whatsNew: "What's new",
    howItWorks: "How Campus Radar works",
    version: "Version",
    versionWeb: "web",
    versionDevelopment: "development",
    versionAsInstalled: "as installed",
    versionUpdate: (date: string, id: string) => `update ${date} (${id})`,
  },
  de: {
    sectionPrivacy: "Privatsphäre",
    sectionNotifications: "Mitteilungen",
    sectionLocation: "Standort",
    sectionLook: "Aussehen",
    sectionProfile: "Profil",
    sectionAccount: "Konto",
    sectionFeedback: "Feedback",
    sectionAbout: "Über die App",

    appearance: "Design",
    appearanceSystem: "System",
    appearanceLight: "Hell",
    appearanceDark: "Dunkel",
    language: "Sprache",
    languageSystem: "Handy",

    ghostMode: "Geistmodus",
    ghostModeInfo1:
      "Versteckt dich vor allen, deinen Gruppen und deinen Freunden: Sie sehen „Versteckt“ statt deines Status, bis du ihn ausschaltest.",
    ghostModeInfo2: "Solange er an ist, wird nichts über dich gesendet.",
    couldNotLoadGhostMode: "Geistmodus konnte nicht geladen werden.",
    couldNotChangeGhostMode: "Geistmodus konnte nicht geändert werden.",
    changeGhostModeError: "Geistmodus konnte nicht geändert werden. Prüf deine Verbindung und versuch es noch mal.",

    privacyPolicy: "Datenschutzerklärung",
    privacyPolicyText: "Was Campus Radar speichert, wer es sieht, deine Rechte.",
    opensInBrowser: "Öffnet sich im Browser",
    couldNotOpenPage: "Die Seite konnte nicht geöffnet werden",

    yourName: "Dein Name",
    saved: "Gespeichert.",
    couldNotLoadName: "Dein Name konnte nicht geladen werden.",
    couldNotSaveName: "Dein Name konnte nicht gespeichert werden.",
    loadNameError: "Dein Name konnte nicht geladen werden. Prüf deine Verbindung und versuch es noch mal.",
    saveNameError: "Dein Name konnte nicht gespeichert werden. Prüf deine Verbindung und versuch es noch mal.",

    signOut: "Abmelden",
    couldNotSignOut: "Abmelden hat nicht geklappt",
    pleaseTryAgain: "Bitte versuch es noch mal.",

    downloadData: "Meine Daten herunterladen",
    downloadDataText: "Eine Datei mit allem, was der Server von Campus Radar über dich speichert.",
    downloadDataInfo1:
      "Dein Konto, Name, Status, Gruppen, Freunde, Pläne, Ankunfts-Mitteilungen, Pings und Feedback, als eine JSON-Datei, die du mit jedem Texteditor öffnen kannst.",
    downloadDataInfo2:
      "Nicht drin: wo genau du bist und deine Wallet. Beides verlässt dieses Handy nie, deshalb hat der Server es nicht.",
    downloadDataSavedTitle: "Gespeichert",
    downloadDataSaved: (fileName) => `${fileName} liegt im Ordner, den du ausgewählt hast.`,
    couldNotDownloadData: "Deine Daten konnten nicht heruntergeladen werden.",
    downloadDataError: "Deine Daten konnten nicht geladen werden. Prüf deine Verbindung und versuch es noch mal.",

    deleteAccount: "Konto löschen",
    deleteAccountTitle: "Konto löschen?",
    deleteAccountMessage:
      "Dein Name, dein Status und deine Gruppenmitgliedschaften werden endgültig gelöscht. Gruppen, in denen nur du bist, ebenfalls, und auch die Wallet auf diesem Handy. Das lässt sich nicht rückgängig machen.",
    delete: "Löschen",
    couldNotDeleteAccount: "Dein Konto konnte nicht gelöscht werden.",
    deleteAccountError: "Dein Konto konnte nicht gelöscht werden. Prüf deine Verbindung und versuch es noch mal.",

    whatsNew: "Neuigkeiten",
    howItWorks: "So funktioniert Campus Radar",
    version: "Version",
    versionWeb: "Web",
    versionDevelopment: "Entwicklung",
    versionAsInstalled: "wie installiert",
    versionUpdate: (date, id) => `Update ${date} (${id})`,
  },
});
