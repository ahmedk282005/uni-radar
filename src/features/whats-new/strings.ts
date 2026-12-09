import { defineStrings } from "@/lib/i18n/strings";

// The "What's new" screen (#87) and the made-up examples in its pictures (TourArt). The cards'
// own words are in tour-strings.ts.
export const whatsNewStrings = defineStrings({
  en: {
    whatsNew: "What's new",
    skip: "Skip",
    cardOf: (card: number, total: number) => `Card ${card} of ${total}`,
    letsGo: "Let's go",
    next: "Next",
    notificationsOn: "Notifications are on",
    phoneBlocks: "Your phone blocks notifications from Campus Radar. Allow them in the phone's settings.",

    // In the pictures
    you: "You",
    noteExample: "library, 2nd floor",
    plans: "Plans",
    newPlan: "New plan",
    planExample: "Mensa at 12:30",
    planGroup: "Jonas · Lerngruppe",
    imIn: "I'm in",
    notToday: "Not today",
    notificationTitle: "Jonas asked: Mensa at 12:30",
    notificationText: "Lerngruppe · Are you in?",
    appNow: "Campus Radar · now",
    joinExample: "Join “Lerngruppe”",
    libraryCard: "TUB library card",
    wantsToBeFriends: "wants to be friends on Campus Radar",
    accept: "Accept",
    notNow: "Not now",
  },
  de: {
    whatsNew: "Neuigkeiten",
    skip: "Überspringen",
    cardOf: (card, total) => `Karte ${card} von ${total}`,
    letsGo: "Los geht's",
    next: "Weiter",
    notificationsOn: "Mitteilungen sind an",
    phoneBlocks: "Dein Handy blockiert Mitteilungen von Campus Radar. Erlaube sie in den Handy-Einstellungen.",

    you: "Du",
    noteExample: "Bibliothek, 2. Stock",
    plans: "Pläne",
    newPlan: "Neuer Plan",
    planExample: "Mensa um 12:30",
    planGroup: "Jonas · Lerngruppe",
    imIn: "Bin dabei",
    notToday: "Heute nicht",
    notificationTitle: "Jonas fragt: Mensa um 12:30",
    notificationText: "Lerngruppe · Bist du dabei?",
    appNow: "Campus Radar · jetzt",
    joinExample: "„Lerngruppe“ beitreten",
    libraryCard: "TUB-Bibliotheksausweis",
    wantsToBeFriends: "möchte auf Campus Radar mit dir befreundet sein",
    accept: "Annehmen",
    notNow: "Nicht jetzt",
  },
});
