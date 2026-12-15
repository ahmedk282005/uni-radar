import { defineStrings } from "@/lib/i18n/strings";

// One-to-one friends (#97): codes, requests, the Friends list.
export const friendStrings = defineStrings({
  en: {
    friends: "Friends",
    friendsCount: (count: number) => `Friends · ${count}`,
    friendsInfo:
      "You and a friend see each other like people in a group of two: status, note and building if it's shared. Add someone with their friend code, link or QR code; they get a request and decide. Either of you can remove the other at any time, and ghost mode hides you from friends too.",
    addAFriend: "Add a friend",
    requestSent: "Request sent",
    opensTakeBack: "Opens take back request",
    opensRemove: "Opens remove friend",
    loadingFriends: "Loading friends",
    noFriendsYet: "No friends added yet.",
    couldNotLoadFriends: "Couldn't load your friends.",
    loadFriendsError: "Couldn't load your friends. Check your connection and try again.",

    // Add a friend
    couldNotLoadCode: "Couldn't load your friend code.",
    linkCopied: "Link copied. Paste it into a chat.",
    newCodeTitle: "Make a new friend code?",
    newCodeMessage: "Your current code and link stop working. Requests already sent stay, and so do your friends.",
    newCode: "New code",
    newCodeReady: "New code ready. The old one no longer works.",
    nowFriends: (name: string) => `You and ${name} are now friends.`,
    requestSentTo: (name: string) => `Request sent to ${name}. Not who you expected? Take it back in the Friends list.`,
    yourFriendCode: "Your friend code",
    loadingYourCode: "Loading your friend code",
    yourFriendCodeLabel: (spelled: string) => `Your friend code ${spelled}`,
    qrOfLink: "QR code of your friend link",
    shareLink: "Share link",
    orEnterTheirCode: "Or enter their code",
    codePlaceholder: "e.g. R4TN8K",
    theirCode: "Your friend's code",
    send: "Send",
    theyDecide: "They get a request and decide. Nothing is shared until they say yes.",

    // A friend link that opened the app
    sendRequestTitle: "Send a friend request?",
    sendRequestSubtitle: "If they accept, you both see when the other is at uni. You can remove each other any time.",
    friendCode: "Friend code",
    sendRequest: "Send request",
    notNow: "Not now",

    // A request you got
    wantsToBeFriends: "wants to be friends on Campus Radar",
    wantsToBeFriendsLabel: (name: string) => `${name} wants to be friends on Campus Radar`,
    accept: "Accept",
    acceptLabel: (name: string) => `Accept ${name}'s friend request`,
    notNowLabel: (name: string) => `Not now for ${name}'s friend request`,

    // After sending
    areFriends: (name: string) => `You and ${name} are friends`,
    sentTo: (name: string) => `Request sent to ${name}`,
    nowSeeEachOther: "You now see when the other is at uni.",
    theyDecideName: (name: string) => `${name} decides. Nothing is shared until they say yes.`,
    ok: "OK",
    notThemTakeBack: (name: string) => `Not ${name}? Take it back`,

    // A friend's sheet
    friendsSince: (date: string, isToday: boolean) => `Friends since ${isToday ? "today" : date}`,
    requestSentOn: (date: string, isToday: boolean, name: string) =>
      `Request sent ${isToday ? "today" : date}. ${name} decides; nothing is shared until they say yes.`,
    removeTitle: (name: string) => `Remove ${name}?`,
    removeMessage: (name: string) =>
      `You and ${name} stop seeing each other. You can add each other again with a friend code.`,
    remove: "Remove",
    removeFriend: "Remove friend",
    takeBackRequest: "Take back request",

    // Tapping someone in a group's member list
    addFriend: "Add friend",
    addFriendLabel: (name: string) => `Send ${name} a friend request`,
    acceptRequestLabel: (name: string) => `Accept ${name}'s friend request`,
    youAreFriends: "You're friends",
    waitingForAnswer: (name: string) => `Request sent. ${name} decides; nothing is shared until they say yes.`,
    asksYou: (name: string) => `${name} sent you a friend request`,

    // Lists of names
    twoNames: (a: string, b: string) => `${a} and ${b}`,
    namesAndMore: (a: string, b: string, more: number) => `${a}, ${b} and ${more} more`,

    // The invite text
    inviteLine1: (link: string) => `Add me as a friend on Campus Radar, then we see when the other is at uni: ${link}`,
    inviteLine2: (code: string) => `In the app: Groups → Add a friend → code ${code}`,
    inviteLine3: (url: string) => `Get Campus Radar: ${url}`,

    // Errors
    noOneWithCode: "Nobody has this friend code. Check it with your friend.",
    enterCode: "Please enter your friend's code.",
    codeFormat: "Friend codes have 6 letters and digits, e.g. R4TN8K.",
    tooManyWrongCodes: "Too many wrong codes. Please try again in an hour.",
    tooManyRequests: "You have 20 friend requests waiting for an answer. Take some back under Groups first.",
    ownCode: "That's your own friend code. Send it to your friend instead.",
    requestNotOpen: "This request isn't open any more.",
    signInAgain: "Please sign in again.",
    notInYourGroup: "You can only add people from your groups.",
  },
  de: {
    friends: "Freunde",
    friendsCount: (count) => `Freunde · ${count}`,
    friendsInfo:
      "Du und eine befreundete Person seht euch wie in einer Zweiergruppe: Status, Notiz und Gebäude, wenn es geteilt wird. Füg jemanden mit Freundescode, Link oder QR-Code hinzu; die Person bekommt eine Anfrage und entscheidet. Ihr könnt euch jederzeit gegenseitig entfernen, und der Geistmodus versteckt dich auch vor Freunden.",
    addAFriend: "Freund hinzufügen",
    requestSent: "Anfrage gesendet",
    opensTakeBack: "Öffnet „Anfrage zurückziehen“",
    opensRemove: "Öffnet „Entfernen“",
    loadingFriends: "Freunde werden geladen",
    noFriendsYet: "Noch keine Freunde hinzugefügt.",
    couldNotLoadFriends: "Deine Freunde konnten nicht geladen werden.",
    loadFriendsError: "Deine Freunde konnten nicht geladen werden. Prüf deine Verbindung und versuch es noch mal.",

    couldNotLoadCode: "Dein Freundescode konnte nicht geladen werden.",
    linkCopied: "Link kopiert. Füg ihn in einen Chat ein.",
    newCodeTitle: "Neuen Freundescode erstellen?",
    newCodeMessage:
      "Dein jetziger Code und Link funktionieren dann nicht mehr. Schon gesendete Anfragen und deine Freunde bleiben.",
    newCode: "Neuer Code",
    newCodeReady: "Neuer Code ist da. Der alte funktioniert nicht mehr.",
    nowFriends: (name) => `Du und ${name} seid jetzt befreundet.`,
    requestSentTo: (name) =>
      `Anfrage an ${name} gesendet. Nicht die richtige Person? Zieh sie in der Freundesliste zurück.`,
    yourFriendCode: "Dein Freundescode",
    loadingYourCode: "Dein Freundescode wird geladen",
    yourFriendCodeLabel: (spelled) => `Dein Freundescode ${spelled}`,
    qrOfLink: "QR-Code deines Freundeslinks",
    shareLink: "Link teilen",
    orEnterTheirCode: "Oder gib den Code der Person ein",
    codePlaceholder: "z. B. R4TN8K",
    theirCode: "Code der Person",
    send: "Senden",
    theyDecide: "Die Person bekommt eine Anfrage und entscheidet. Nichts wird geteilt, bis sie Ja sagt.",

    sendRequestTitle: "Freundschaftsanfrage senden?",
    sendRequestSubtitle:
      "Wenn die Person annimmt, seht ihr beide, wann die andere an der Uni ist. Ihr könnt euch jederzeit entfernen.",
    friendCode: "Freundescode",
    sendRequest: "Anfrage senden",
    notNow: "Nicht jetzt",

    wantsToBeFriends: "möchte sich auf Campus Radar mit dir befreunden",
    wantsToBeFriendsLabel: (name) => `${name} möchte sich auf Campus Radar mit dir befreunden`,
    accept: "Annehmen",
    acceptLabel: (name) => `Freundschaftsanfrage von ${name} annehmen`,
    notNowLabel: (name) => `Freundschaftsanfrage von ${name}: Nicht jetzt`,

    areFriends: (name) => `Du und ${name} seid befreundet`,
    sentTo: (name) => `Anfrage an ${name} gesendet`,
    nowSeeEachOther: "Ihr seht jetzt, wann die andere Person an der Uni ist.",
    theyDecideName: (name) => `${name} entscheidet. Nichts wird geteilt, bis ${name} Ja sagt.`,
    ok: "OK",
    notThemTakeBack: (name) => `Nicht ${name}? Zurückziehen`,

    friendsSince: (date, isToday) => `Befreundet seit ${isToday ? "heute" : `dem ${date}`}`,
    requestSentOn: (date, isToday, name) =>
      `Anfrage ${isToday ? "heute" : `am ${date}`} gesendet. ${name} entscheidet; nichts wird geteilt, bis ${name} Ja sagt.`,
    removeTitle: (name) => `${name} entfernen?`,
    removeMessage: (name) =>
      `Du und ${name} seht euch dann nicht mehr. Mit einem Freundescode könnt ihr euch wieder hinzufügen.`,
    remove: "Entfernen",
    removeFriend: "Freund entfernen",
    takeBackRequest: "Anfrage zurückziehen",

    addFriend: "Freund hinzufügen",
    addFriendLabel: (name) => `${name} eine Freundschaftsanfrage senden`,
    acceptRequestLabel: (name) => `Freundschaftsanfrage von ${name} annehmen`,
    youAreFriends: "Ihr seid befreundet",
    waitingForAnswer: (name) => `Anfrage gesendet. ${name} entscheidet; nichts wird geteilt, bis die Person Ja sagt.`,
    asksYou: (name) => `${name} hat dir eine Freundschaftsanfrage geschickt`,

    twoNames: (a, b) => `${a} und ${b}`,
    namesAndMore: (a, b, more) => `${a}, ${b} und ${more} weitere`,

    inviteLine1: (link) => `Füg mich auf Campus Radar als Freund hinzu, dann sehen wir, wann der andere an der Uni ist: ${link}`,
    inviteLine2: (code) => `In der App: Gruppen → Freund hinzufügen → Code ${code}`,
    inviteLine3: (url) => `Campus Radar herunterladen: ${url}`,

    noOneWithCode: "Niemand hat diesen Freundescode. Prüf ihn mit der Person.",
    enterCode: "Bitte gib den Freundescode ein.",
    codeFormat: "Freundescodes haben 6 Buchstaben und Ziffern, z. B. R4TN8K.",
    tooManyWrongCodes: "Zu viele falsche Codes. Bitte versuch es in einer Stunde noch mal.",
    tooManyRequests: "Du hast 20 Freundschaftsanfragen, die auf Antwort warten. Zieh zuerst unter Gruppen welche zurück.",
    ownCode: "Das ist dein eigener Freundescode. Schick ihn lieber der anderen Person.",
    requestNotOpen: "Diese Anfrage ist nicht mehr offen.",
    signInAgain: "Bitte melde dich noch mal an.",
    notInYourGroup: "Du kannst nur Leute aus deinen Gruppen hinzufügen.",
  },
});
