import { defineStrings } from "@/lib/i18n/strings";

import type { MessageSummary } from "./tune-feed";

// Your TUNE messages on the Wallet tab (#333): exam statuses and other personal messages from
// TUNE, with a notification when a new one arrives.
export const tuneStrings = defineStrings({
  en: {
    title: "TUNE messages",
    info: "When TUNE has news for you, like a new exam status, it shows up here and your phone tells you.",
    staysHere:
      "Your feed link stays on this phone, like a password. Only this phone reads your messages from TUNE: they never reach Campus Radar's server, and your friends can't see them.",
    whenChecked:
      "Your phone checks now and then in the background, but Android and iPhone decide when. A notification can come late: on Android often 15 minutes or more, on iPhones sometimes hours. Opening the app always checks.",
    emptyHeading: "Get your TUNE messages here",
    addButton: "Add your TUNE feed",
    change: "Settings",
    changeLabel: "TUNE messages settings",

    // The sheet that adds the link
    sheetTitle: "Your messages from TUNE",
    step1: "Open TUNE and sign in.",
    step2: "Go to Service → Persönliche Einstellungen → Benachrichtigungen und Kommunikation → Kommunikationskanäle anpassen, then the Feed tab.",
    step3: "Press and hold “Als Feed abonnieren”, copy the link and paste it here.",
    openTune: "Open TUNE",
    linkLabel: "Feed link from TUNE",
    linkPlaceholder: "https://tune.tuhh.de/…",
    add: "Add",
    linkIsPrivate:
      "The link works like a password: it stays on this phone, and only this phone reads your messages with it. If it ever gets out, tap “Feed-Sicherheitsmaßnahmen erneuern” on the same TUNE page: the old link stops working.",

    // The sheet for an added feed
    checkedAt: (time: string) => `Checked ${time}`,
    notify: "Notify me about new messages",
    blockedInSettings: "Notifications are blocked in your phone's settings.",
    openPhoneSettings: "Open phone settings",
    // Asked right after switching on (or adding the feed) while the phone blocks them.
    // Under the Wallet's list whenever alerts can't reach you (owner, Dec 15).
    notifyOffWarning: "Notifications for TUNE messages are off, so you won't hear about new ones.",
    turnOn: "Turn on",
    phoneOffWarning: "Notifications are turned off on this phone, so you won't hear about new TUNE messages.",
    // Asked before the switch goes off (owner, Dec 15): easy to miss an exam status otherwise.
    turnOffTitle: "Turn off TUNE notifications?",
    turnOffText: "You won't hear about new TUNE messages, like a new exam status. They still show here in the Wallet.",
    turnOff: "Turn off",
    notificationsOffTitle: "Turn on notifications?",
    notificationsOffText:
      "Notifications are turned off on this phone, so you won't hear about new TUNE messages. Turn them on for Campus Radar in your phone's settings.",
    checkNow: "Check now",
    replace: "Use another link",
    remove: "Remove",
    removeTitle: "Remove your TUNE feed?",
    removeText: "The link and your messages are only saved on this phone. You can add them again any time.",

    // The list
    noMessages: "No messages from TUNE yet.",
    showAll: (count: number) => `Show all ${count}`,
    showFewer: "Show fewer",
    newStatus: "New status",
    updates: (count: number) => `${count} updates`,
    opensInTune: "Opens it in TUNE",
    rowLabel: (text: string, time: string) => `${text}, ${time}`,

    // Notifications
    channelName: "TUNE messages",
    noticeTitle: "TUNE",
    manyNew: (count: number) => `${count} new messages in TUNE`,
    statusLine: (exam: string) => `New status: ${exam}`,

    // Problems
    notALink: "That isn't a TUNE link. Paste the whole feed link, starting with https://tune.tuhh.de",
    notAFeed: "That link doesn't lead to your messages. Copy the feed link from TUNE (RSS).",
    linkFailed: "Couldn't reach TUNE. Check your connection and try again.",
    refused: "TUNE doesn't accept your feed link any more (it was probably renewed in TUNE). Copy the new one.",
    offline: (time: string) => `Couldn't check TUNE. These are your messages from ${time}.`,
    couldNotSave: "Couldn't save that. Try again.",
  },
  de: {
    title: "TUNE-Meldungen",
    info: "Wenn TUNE Neuigkeiten für dich hat, zum Beispiel einen neuen Prüfungsstatus, erscheinen sie hier und dein Handy sagt dir Bescheid.",
    staysHere:
      "Dein Feed-Link bleibt wie ein Passwort auf diesem Handy. Nur dieses Handy liest damit deine Meldungen aus TUNE: Sie kommen nie auf den Server von Campus Radar, und deine Freunde können sie nicht sehen.",
    whenChecked:
      "Dein Handy schaut ab und zu im Hintergrund nach, aber wann, entscheiden Android und iPhone. Eine Mitteilung kann sich verspäten: auf Android oft um 15 Minuten oder mehr, auf iPhones manchmal um Stunden. Beim Öffnen der App wird immer nachgeschaut.",
    emptyHeading: "Hol dir deine TUNE-Meldungen hierher",
    addButton: "TUNE-Feed hinzufügen",
    change: "Einstellungen",
    changeLabel: "Einstellungen für TUNE-Meldungen",

    sheetTitle: "Deine Meldungen aus TUNE",
    step1: "Öffne TUNE und melde dich an.",
    step2: "Geh zu Service → Persönliche Einstellungen → Benachrichtigungen und Kommunikation → Kommunikationskanäle anpassen und dann zum Tab „Feed“.",
    step3: "Halt „Als Feed abonnieren“ gedrückt, kopier den Link und füg ihn hier ein.",
    openTune: "TUNE öffnen",
    linkLabel: "Feed-Link aus TUNE",
    linkPlaceholder: "https://tune.tuhh.de/…",
    add: "Hinzufügen",
    linkIsPrivate:
      "Der Link ist wie ein Passwort: Er bleibt auf diesem Handy, und nur dieses Handy liest damit deine Meldungen. Falls er doch mal rausgeht, tipp auf derselben TUNE-Seite auf „Feed-Sicherheitsmaßnahmen erneuern“: Dann funktioniert der alte Link nicht mehr.",

    checkedAt: (time) => `Nachgeschaut ${time}`,
    notify: "Mitteilung bei neuen Meldungen",
    blockedInSettings: "Mitteilungen sind in den Einstellungen deines Handys blockiert.",
    openPhoneSettings: "Handy-Einstellungen öffnen",
    notifyOffWarning: "TUNE-Mitteilungen sind ausgeschaltet, also erfährst du nichts von neuen Meldungen.",
    turnOn: "Einschalten",
    phoneOffWarning: "Mitteilungen sind auf diesem Handy ausgeschaltet, also erfährst du nichts von neuen TUNE-Meldungen.",
    turnOffTitle: "TUNE-Mitteilungen ausschalten?",
    turnOffText:
      "Dann erfährst du nichts mehr von neuen TUNE-Meldungen, zum Beispiel einem neuen Prüfungsstatus. Hier in der Wallet siehst du sie weiterhin.",
    turnOff: "Ausschalten",
    notificationsOffTitle: "Mitteilungen einschalten?",
    notificationsOffText:
      "Mitteilungen sind auf diesem Handy ausgeschaltet, also erfährst du nichts von neuen TUNE-Meldungen. Schalte sie in den Einstellungen deines Handys für Campus Radar ein.",
    checkNow: "Jetzt nachschauen",
    replace: "Anderen Link nehmen",
    remove: "Entfernen",
    removeTitle: "TUNE-Feed entfernen?",
    removeText: "Der Link und deine Meldungen sind nur auf diesem Handy gespeichert. Du kannst sie jederzeit wieder hinzufügen.",

    noMessages: "Noch keine Meldungen aus TUNE.",
    showAll: (count) => `Alle ${count} zeigen`,
    showFewer: "Weniger zeigen",
    newStatus: "Neuer Status",
    updates: (count) => `${count} Änderungen`,
    opensInTune: "Öffnet sie in TUNE",
    rowLabel: (text, time) => `${text}, ${time}`,

    channelName: "TUNE-Meldungen",
    noticeTitle: "TUNE",
    manyNew: (count) => `${count} neue Meldungen in TUNE`,
    statusLine: (exam) => `Neuer Status: ${exam}`,

    notALink: "Das ist kein TUNE-Link. Füg den ganzen Feed-Link ein, beginnend mit https://tune.tuhh.de",
    notAFeed: "Dieser Link führt nicht zu deinen Meldungen. Kopier den Feed-Link (RSS) aus TUNE.",
    linkFailed: "TUNE ist nicht erreichbar. Prüf deine Verbindung und versuch es noch mal.",
    refused: "TUNE nimmt deinen Feed-Link nicht mehr an (er wurde wohl in TUNE erneuert). Kopier den neuen.",
    offline: (time) => `TUNE war nicht erreichbar. Das sind deine Meldungen von ${time}.`,
    couldNotSave: "Das konnte nicht gespeichert werden. Versuch es noch mal.",
  },
});

type SummaryWords = { statusLine: (exam: string) => string };

// One line for a notification: "New status: Rechnernetze (Klausur)", or TUNE's own text.
export function summaryLine(summary: MessageSummary, s: SummaryWords): string {
  return summary.kind === "exam-status" ? `${s.statusLine(summary.exam)} (${summary.examType})` : summary.text;
}
