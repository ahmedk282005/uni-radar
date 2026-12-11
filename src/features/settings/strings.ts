import { defineStrings } from "@/lib/i18n/strings";

// The Settings tab and its own rows (other features' rows keep their texts with them).
export const settingsStrings = defineStrings({
  en: {
    // The sections, top to bottom (#297). Other texts point to "Settings → Location" and
    // "Settings → Privacy", so those two names stay.
    sectionProfile: "Profile",
    sectionLocation: "Location",
    sectionPrivacy: "Privacy",
    sectionNotifications: "Notifications",
    sectionAppearance: "Appearance",
    sectionHelp: "Help & info",
    sectionAccount: "Account",

    appearance: "Theme",
    appearanceSystem: "System",
    appearanceLight: "Light",
    appearanceDark: "Dark",
    language: "Language",
    languageSystem: "System",

    ghostMode: "Ghost mode",
    ghostModeInfo1:
      'Hides you from everyone, your groups and your friends: they see "Hidden" instead of your status, until you turn it off.',
    ghostModeInfo2: "While it's on, nothing about you is sent.",
    couldNotLoadGhostMode: "Couldn't load ghost mode.",
    couldNotChangeGhostMode: "Couldn't change ghost mode.",
    changeGhostModeError: "Couldn't change ghost mode. Check your connection and try again.",

    privacyPolicy: "Privacy policy",
    opensInBrowser: "Opens in the browser",
    couldNotOpenPage: "Couldn't open the page",

    name: "Name",
    changeName: "Change your name",
    nameSubtitle: "Your groups and friends see this name.",
    couldNotLoadName: "Couldn't load your name.",
    couldNotSaveName: "Couldn't save your name.",
    loadNameError: "Couldn't load your name. Check your connection and try again.",
    saveNameError: "Couldn't save your name. Check your connection and try again.",

    signOut: "Sign out",
    couldNotSignOut: "Couldn't sign out",
    pleaseTryAgain: "Please try again.",

    downloadData: "Download your data",
    downloadDataSavedTitle: "Saved",
    downloadDataSaved: (fileName: string) => `${fileName} is in the folder you picked.`,
    couldNotDownloadData: "Couldn't download your data.",
    downloadDataError: "Couldn't load your data. Check your connection and try again.",

    deleteAccount: "Delete account",
    deleteAccountTitle: "Delete your account?",
    deleteAccountMessage:
      "Your name, your photo, your status and your group memberships are deleted for good. Groups where you're the only member are deleted too, and so is the wallet on this phone. This can't be undone.",
    delete: "Delete",
    couldNotDeleteAccount: "Couldn't delete your account.",
    deleteAccountError: "Couldn't delete your account. Check your connection and try again.",
    deleteAccountPhotoError: "Couldn't delete your photo, so your account is still there. Check your connection and try again.",

    whatsNew: "What's new",
    howItWorks: "How Campus Radar works",
    versionLine: (version: string) => `Campus Radar ${version}`,
    versionWeb: "Web",
    versionDevelopment: "Development build",
    versionAsInstalled: "Installed build",
    versionUpdate: (date: string, id: string) => `Update ${date} (${id})`,
  },
  de: {
    sectionProfile: "Profil",
    sectionLocation: "Standort",
    sectionPrivacy: "Privatsphäre",
    sectionNotifications: "Mitteilungen",
    sectionAppearance: "Darstellung",
    sectionHelp: "Hilfe & Infos",
    sectionAccount: "Konto",

    appearance: "Design",
    appearanceSystem: "System",
    appearanceLight: "Hell",
    appearanceDark: "Dunkel",
    language: "Sprache",
    languageSystem: "System",

    ghostMode: "Geistmodus",
    ghostModeInfo1:
      "Versteckt dich vor allen, deinen Gruppen und deinen Freunden: Sie sehen „Versteckt“ statt deines Status, bis du ihn ausschaltest.",
    ghostModeInfo2: "Solange er an ist, wird nichts über dich gesendet.",
    couldNotLoadGhostMode: "Geistmodus konnte nicht geladen werden.",
    couldNotChangeGhostMode: "Geistmodus konnte nicht geändert werden.",
    changeGhostModeError: "Geistmodus konnte nicht geändert werden. Prüf deine Verbindung und versuch es noch mal.",

    privacyPolicy: "Datenschutzerklärung",
    opensInBrowser: "Öffnet sich im Browser",
    couldNotOpenPage: "Die Seite konnte nicht geöffnet werden",

    name: "Name",
    changeName: "Namen ändern",
    nameSubtitle: "Deine Gruppen und Freunde sehen diesen Namen.",
    couldNotLoadName: "Dein Name konnte nicht geladen werden.",
    couldNotSaveName: "Dein Name konnte nicht gespeichert werden.",
    loadNameError: "Dein Name konnte nicht geladen werden. Prüf deine Verbindung und versuch es noch mal.",
    saveNameError: "Dein Name konnte nicht gespeichert werden. Prüf deine Verbindung und versuch es noch mal.",

    signOut: "Abmelden",
    couldNotSignOut: "Abmelden hat nicht geklappt",
    pleaseTryAgain: "Bitte versuch es noch mal.",

    downloadData: "Deine Daten herunterladen",
    downloadDataSavedTitle: "Gespeichert",
    downloadDataSaved: (fileName) => `${fileName} liegt im Ordner, den du ausgewählt hast.`,
    couldNotDownloadData: "Deine Daten konnten nicht heruntergeladen werden.",
    downloadDataError: "Deine Daten konnten nicht geladen werden. Prüf deine Verbindung und versuch es noch mal.",

    deleteAccount: "Konto löschen",
    deleteAccountTitle: "Konto löschen?",
    deleteAccountMessage:
      "Dein Name, dein Foto, dein Status und deine Gruppenmitgliedschaften werden endgültig gelöscht. Gruppen, in denen nur du bist, ebenfalls, und auch die Wallet auf diesem Handy. Das lässt sich nicht rückgängig machen.",
    delete: "Löschen",
    couldNotDeleteAccount: "Dein Konto konnte nicht gelöscht werden.",
    deleteAccountError: "Dein Konto konnte nicht gelöscht werden. Prüf deine Verbindung und versuch es noch mal.",
    deleteAccountPhotoError: "Dein Foto konnte nicht gelöscht werden, darum gibt es dein Konto noch. Prüf deine Verbindung und versuch es noch mal.",

    whatsNew: "Neuigkeiten",
    howItWorks: "So funktioniert Campus Radar",
    versionLine: (version) => `Campus Radar ${version}`,
    versionWeb: "Web",
    versionDevelopment: "Entwicklungs-Build",
    versionAsInstalled: "Installierte Version",
    versionUpdate: (date, id) => `Update ${date} (${id})`,
  },
});
