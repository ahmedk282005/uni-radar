import { defineStrings } from "@/lib/i18n/strings";

// Notifications (#23) and "Tell me when X arrives" (#25).
export const notificationStrings = defineStrings({
  en: {
    notifications: "Notifications",
    // The switch in Settings → Notifications (#297: no ⓘ, the name says it).
    pushNotifications: "Push notifications",
    comingWithIphoneApp: "Coming with the iPhone app.",
    blockedInSettings: "Blocked in your phone's settings.",
    sendTest: "Send test notification",
    openPhoneSettings: "Open phone settings",
    somethingWentWrong: "Something went wrong. Please try again.",
    // Asked before the switch goes off (owner, Dec 15).
    turnOffTitle: "Turn off push notifications?",
    turnOffText: "You won't hear about plans, pings, friend requests or friends arriving. TUNE messages have their own switch in the Wallet.",
    turnOff: "Turn off",
    serverDoesNotKnowPhone: "The server doesn't know this phone yet. Turn notifications off and on again.",
    testSent: "Test sent",
    testSentText: "It should arrive in a few seconds.",
    couldNotSendTest: "Couldn't send a test.",
    turnOnError: "Couldn't turn on notifications. Check your connection and try again.",
    turnOffError: "Couldn't turn off notifications. Check your connection and try again.",
    testError: "Couldn't send a test. Check your connection and try again.",
    noProjectId: "This build can't receive notifications (no EAS project id).",
    setupError: "Couldn't set up notifications on this phone. Check your connection and try again.",
    channelName: "Friends and plans",
    // The buttons under a plan's notification (#24).
    buttonImIn: "I'm in",
    buttonNotToday: "Not today",

    // The card on the radar
    turnOnNotifications: "Turn on notifications",
    turningOn: "Turning on…",
    turnOn: "Turn on",
    notNow: "Not now",
    phoneBlocks: "Your phone blocks notifications from Campus Radar. Settings → Notifications shows how to allow them.",
    couldNotTurnOn: "Couldn't turn on notifications.",
    // What the card says when something was missed (#254). The title stays on one line.
    missedTitle: (pings: number, plans: number) => {
      const ping = pings === 1 ? "1 ping" : `${pings} pings`;
      const plan = plans === 1 ? "1 plan" : `${plans} plans`;
      if (pings > 0 && plans > 0) {
        return `Missed: ${ping}, ${plan}`;
      }
      return pings > 0 ? `You missed ${ping}` : `${plan} made without you`;
    },
    missedText: "Notifications are off, so pings and plans from your friends don't reach you. Turn them on to hear right away.",

    // Arrivals
    tellFriends: "Tell friends when I arrive",
    tellFriendsInfo1:
      "Friends in your groups can then tap the bell next to your name on a group's page to get a notification when you arrive at uni. They only learn that you arrived, never where.",
    tellFriendsInfo2: "“Choose who may follow you” lets you leave single friends out. Turning this off stops it for everyone.",
    chooseWhoMayFollow: "Choose who may follow you",
    couldNotLoad: "Couldn't load.",
    couldNotSave: "Couldn't save.",
    whoMayFollow: "Who may follow you",
    whoMayFollowSubtitle:
      "Switched off, someone can't get a notification when you arrive. They only see that it isn't turned on.",
    noPeopleYet: "No friends or group members yet.",
    cantFollow: "Can't follow you",
    follows: "Follows you",
    canFollow: "Can follow you",
    mayFollowLabel: (name: string) => `${name} may follow your arrivals`,
    bellOn: (name: string) => `You'll hear when ${name} arrives. Tap to stop.`,
    bellOff: (name: string) => `Tell me when ${name} arrives`,
    bellNotAllowed: (name: string) => `${name} hasn't allowed arrival notifications`,
    and: "and",
    nobodyFollows: "Nobody follows you yet.",
    followsYou: (names: string, count: number) => (count === 1 ? `${names} follows you.` : `${names} follow you.`),
    blockedTitle: "Notifications are blocked",
    blockedText:
      "Your phone's settings block notifications from Campus Radar. Allow them there, then tap the bell again.",
    couldNotSaveTitle: "Couldn't save",
    pleaseTryAgain: "Please try again.",
    notTurnedOnTitle: (name: string) => `${name} hasn't turned this on`,
    notTurnedOnText: (name: string) =>
      `Once ${name} turns on "Tell friends when I arrive" in Settings → Notifications, you can tap the bell to hear when they get to uni.`,
    loadArrivalsError: "Couldn't load arrival notifications. Check your connection and try again.",
    notAllowedAnyMore: "They don't allow arrival notifications (any more).",
    saveError: "Couldn't save. Check your connection and try again.",
  },
  de: {
    notifications: "Mitteilungen",
    pushNotifications: "Push-Mitteilungen",
    comingWithIphoneApp: "Kommt mit der iPhone-App.",
    blockedInSettings: "In den Handy-Einstellungen blockiert.",
    sendTest: "Test-Mitteilung senden",
    openPhoneSettings: "Handy-Einstellungen öffnen",
    somethingWentWrong: "Etwas ist schiefgelaufen. Bitte versuch es noch mal.",
    turnOffTitle: "Push-Mitteilungen ausschalten?",
    turnOffText:
      "Dann erfährst du nichts mehr von Plänen, Pings, Freundschaftsanfragen oder Freunden, die ankommen. TUNE-Meldungen haben ihren eigenen Schalter in der Wallet.",
    turnOff: "Ausschalten",
    serverDoesNotKnowPhone: "Der Server kennt dieses Handy noch nicht. Schalte Mitteilungen aus und wieder an.",
    testSent: "Test gesendet",
    testSentText: "Er sollte in ein paar Sekunden ankommen.",
    couldNotSendTest: "Test konnte nicht gesendet werden.",
    turnOnError: "Mitteilungen konnten nicht eingeschaltet werden. Prüf deine Verbindung und versuch es noch mal.",
    turnOffError: "Mitteilungen konnten nicht ausgeschaltet werden. Prüf deine Verbindung und versuch es noch mal.",
    testError: "Test konnte nicht gesendet werden. Prüf deine Verbindung und versuch es noch mal.",
    noProjectId: "Diese Version kann keine Mitteilungen empfangen (keine EAS-Projekt-ID).",
    setupError: "Mitteilungen konnten auf diesem Handy nicht eingerichtet werden. Prüf deine Verbindung und versuch es noch mal.",
    channelName: "Freunde und Pläne",
    buttonImIn: "Bin dabei",
    buttonNotToday: "Heute nicht",

    turnOnNotifications: "Mitteilungen einschalten",
    turningOn: "Wird eingeschaltet …",
    turnOn: "Einschalten",
    notNow: "Nicht jetzt",
    phoneBlocks:
      "Dein Handy blockiert Mitteilungen von Campus Radar. Unter Einstellungen → Mitteilungen steht, wie du sie erlaubst.",
    couldNotTurnOn: "Mitteilungen konnten nicht eingeschaltet werden.",
    missedTitle: (pings, plans) => {
      const ping = pings === 1 ? "1 Ping" : `${pings} Pings`;
      const plan = plans === 1 ? "1 Plan" : `${plans} Pläne`;
      if (pings > 0 && plans > 0) {
        return `Verpasst: ${ping}, ${plan}`;
      }
      return pings > 0 ? `${ping} verpasst` : `${plan} ohne dich`;
    },
    missedText:
      "Mitteilungen sind aus, deshalb erreichen dich Pings und Pläne deiner Freunde nicht. Schalte sie ein, dann erfährst du es sofort.",

    tellFriends: "Freunden sagen, wenn ich ankomme",
    tellFriendsInfo1:
      "Leute aus deinen Gruppen können dann auf der Gruppenseite die Glocke neben deinem Namen antippen und bekommen eine Mitteilung, wenn du an der Uni ankommst. Sie erfahren nur, dass du angekommen bist, nie wo.",
    tellFriendsInfo2:
      "Mit „Wähle, wer dir folgen darf“ kannst du einzelne Leute ausschließen. Ausgeschaltet ist es für alle aus.",
    chooseWhoMayFollow: "Wähle, wer dir folgen darf",
    couldNotLoad: "Laden hat nicht geklappt.",
    couldNotSave: "Speichern hat nicht geklappt.",
    whoMayFollow: "Wer dir folgen darf",
    whoMayFollowSubtitle:
      "Ausgeschaltet bekommt die Person keine Mitteilung, wenn du ankommst. Sie sieht nur, dass es nicht eingeschaltet ist.",
    noPeopleYet: "Noch keine Freunde oder Gruppenmitglieder.",
    cantFollow: "Kann dir nicht folgen",
    follows: "Folgt dir",
    canFollow: "Kann dir folgen",
    mayFollowLabel: (name) => `${name} darf deinen Ankünften folgen`,
    bellOn: (name) => `Du erfährst, wenn ${name} ankommt. Tippen zum Beenden.`,
    bellOff: (name) => `Sag mir, wenn ${name} ankommt`,
    bellNotAllowed: (name) => `${name} hat Ankunfts-Mitteilungen nicht erlaubt`,
    and: "und",
    nobodyFollows: "Noch folgt dir niemand.",
    followsYou: (names, count) => (count === 1 ? `${names} folgt dir.` : `${names} folgen dir.`),
    blockedTitle: "Mitteilungen sind blockiert",
    blockedText:
      "Die Einstellungen deines Handys blockieren Mitteilungen von Campus Radar. Erlaube sie dort und tippe dann noch mal auf die Glocke.",
    couldNotSaveTitle: "Speichern hat nicht geklappt",
    pleaseTryAgain: "Bitte versuch es noch mal.",
    notTurnedOnTitle: (name) => `${name} hat das nicht eingeschaltet`,
    notTurnedOnText: (name) =>
      `Sobald ${name} unter Einstellungen → Mitteilungen „Freunden sagen, wenn ich ankomme“ einschaltet, kannst du die Glocke antippen und erfährst, wenn ${name} an der Uni ankommt.`,
    loadArrivalsError: "Ankunfts-Mitteilungen konnten nicht geladen werden. Prüf deine Verbindung und versuch es noch mal.",
    notAllowedAnyMore: "Diese Person erlaubt Ankunfts-Mitteilungen nicht (mehr).",
    saveError: "Speichern hat nicht geklappt. Prüf deine Verbindung und versuch es noch mal.",
  },
});
