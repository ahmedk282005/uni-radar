import { defineStrings } from "@/lib/i18n/strings";

// German names for the campus buildings that aren't just "building K". The English names live
// with the outlines in constants/campus-buildings.ts.
const GERMAN_BUILDINGS: Record<string, { short: string; near: string }> = {
  H: { short: "Audimax I (H)", near: "beim Audimax I (H)" },
  I: { short: "Mensa (I)", near: "bei der Mensa (I)" },
  J: { short: "Bibliothek (J)", near: "bei der Bibliothek (J)" },
};

function capitalize(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

function lowerFirst(text: string): string {
  return `${text.charAt(0).toLowerCase()}${text.slice(1)}`;
}

// The radar, statuses and notes: who is at uni, where, and since when.
export const presenceStrings = defineStrings({
  en: {
    // Statuses
    atUni: "At uni",
    atUniIn: (place: string) => `At uni · ${place}`,
    atUniSince: (time: string) => `At uni since ${time}`,
    notAtUni: "Not at uni",
    hidden: "Hidden",
    unknown: "Unknown",
    noSignal: "No signal",
    // `label` is the English name from constants/campus-buildings.ts: "the Mensa (I)", "building K".
    nearBuilding: (_id: string, label: string) => `near ${label}`,
    buildingName: (_id: string, label: string) => capitalize(label.replace(/^the /, "")),

    // Headlines
    nobodyAtUniYet: "Nobody at uni yet",
    friendsAtUni: (count: number) => (count === 1 ? "1 friend at uni" : `${count} friends at uni`),
    peopleAtUni: (count: number) => (count === 1 ? "1 person at uni" : `${count} people at uni`),
    // Under the big number over the radar
    peopleAtUniNow: (count: number) => (count === 1 ? "person at uni right now" : "people at uni right now"),
    friendsAtUniNow: (count: number) => (count === 1 ? "friend at uni right now" : "friends at uni right now"),
    // The group picker under the switch, on Groups
    allGroups: "All groups",
    groupPicker: (shown: string) => `Groups: ${shown}`,
    showOnRadar: "Show on the radar",

    // The line about you under the headline
    ghostNobodySees: "Ghost mode: nobody sees you",
    youNote: (note: string) => `You: “${note}”`,
    youNoUpdate: "You: no update for 12 hours",
    youStatus: (status: string) => `You: ${lowerFirst(status)}`,
    tapToAddNote: "tap to add a note",
    tapToChange: "tap your circle to change",
    youFree: (time: string) => `You: free till ${time}`,
    yourStatusLabel: (status: string, note: string | null, freeTill: string | null) =>
      `Your status: ${status}${freeTill !== null ? `, free till ${freeTill}` : ""}${note !== null ? `, note “${note}”` : ""}. Change`,
    ghostMode: "ghost mode",

    // Filters
    everyone: "Everyone",
    friends: "Friends",
    groups: "Groups",
    filterLabel: "Show",

    // A friend's row
    friendLabel: (name: string, place: string | null, note: string | null, freeTill: string | null) =>
      `${name}, at uni${freeTill !== null ? `, free till ${freeTill}` : ""}${place !== null ? `, ${place}` : ""}${note !== null ? `. Note: ${note}` : ""}`,
    justArrived: "just arrived",
    freeTill: (time: string) => `free till ${time}`,
    ping: (name: string) => `Ping ${name}`,

    // The radar screen
    atUniNow: "At uni now",
    nobodyHereYet: "Nobody here yet.",
    noFriendsYet: "No friends yet",
    noFriendsYetText: "Add someone with their friend code to see them here.",
    ghostHidesFriends: "Friends and groups are hidden",
    ghostHidesFriendsText: "You're in ghost mode, so you can't see your friends and groups either. Turn off ghost mode in Settings to see them. Everyone still works, with anonymous avatars.",
    noGroupsYet: "No groups yet",
    noGroupsYetText: "Join a group with its invite code, or start one.",
    joinOrStartGroup: "Join or start a group",
    waitingFor: (names: string) => `Waiting for ${names}`,
    seeFriendsByName: "See your friends by name",
    quietInHere: "It's quiet in here",
    onceTheyAccept: "Once they accept, you see each other here.",
    inviteToSee: "Invite friends to see them here.",
    inviteFriends: "Invite friends",
    loadPlansError: "Couldn't load plans. Pull down to try again.",

    // Your status sheet
    yourStatus: "Your status",
    yourStatusSubtitle: "Detection sets this for you. Change it if it got it wrong.",
    atUniText: "Friends see you're here and since when.",
    notAtUniText: "Until detection sees you arrive.",
    ghostModeTitle: "Ghost mode",
    ghostModeText: "Hidden from every group. Nothing is sent.",
    saving: "Saving…",
    noteForFriends: "Note for your friends",
    notePlaceholder: "e.g. in the library till 3",
    noteIdea1: "Mensa at 12?",
    noteIdea2: "in the library",
    noteIdea3: "free after 2",
    noteIdea4: "exam mode, don't disturb",
    noteGone: "Gone when you leave campus or at midnight.",
    removeNote: "Remove",
    postNote: "Post note",
    imFree: "I'm free",
    imFreeText: "Friends see “free till …” by your name. Ends by itself.",
    freeFor: (minutes: number) => (minutes < 60 ? `${minutes} min` : minutes === 60 ? "1 hour" : `${minutes / 60} hours`),
    freeForLabel: (minutes: number) =>
      `Free for ${minutes < 60 ? `${minutes} minutes` : minutes === 60 ? "1 hour" : `${minutes / 60} hours`}`,
    youreFreeTill: (time: string) => `Free till ${time}`,
    notFreeAnymore: "Not free anymore",

    // Errors
    loadGroupError: "Couldn't load your group. Check your connection and try again.",
    loadFriendsError: "Couldn't load your friends. Check your connection and try again.",
    loadStatusError: "Couldn't load your status. Check your connection and try again.",
    saveStatusError: "Couldn't save your status. Check your connection and try again.",
    statusNotChanged: "Your status wasn't changed: ghost mode is on, or you're no longer signed in.",
    saveNoteError: "Couldn't save your note. Check your connection and try again.",
    notesOnlyAtUni: "Notes are only for when you're at uni.",
    saveFreeError: "Couldn't save that you're free. Check your connection and try again.",
    freeOnlyAtUni: "“I'm free” is only for when you're at uni.",
  },
  de: {
    atUni: "An der Uni",
    atUniIn: (place) => `An der Uni · ${place}`,
    atUniSince: (time) => `An der Uni seit ${time}`,
    notAtUni: "Nicht an der Uni",
    hidden: "Versteckt",
    unknown: "Unbekannt",
    noSignal: "Kein Signal",
    nearBuilding: (id) => GERMAN_BUILDINGS[id]?.near ?? `bei Gebäude ${id}`,
    buildingName: (id) => GERMAN_BUILDINGS[id]?.short ?? `Gebäude ${id}`,

    nobodyAtUniYet: "Noch niemand an der Uni",
    friendsAtUni: (count) => (count === 1 ? "1 Freund an der Uni" : `${count} Freunde an der Uni`),
    peopleAtUni: (count) => (count === 1 ? "1 Person an der Uni" : `${count} Leute an der Uni`),
    peopleAtUniNow: (count) => (count === 1 ? "Person gerade an der Uni" : "Leute gerade an der Uni"),
    friendsAtUniNow: (count) => (count === 1 ? "Freund gerade an der Uni" : "Freunde gerade an der Uni"),
    allGroups: "Alle Gruppen",
    groupPicker: (shown) => `Gruppen: ${shown}`,
    showOnRadar: "Auf dem Radar zeigen",

    ghostNobodySees: "Geistmodus: Niemand sieht dich",
    youNote: (note) => `Du: „${note}“`,
    youNoUpdate: "Du: seit 12 Stunden kein Update",
    youStatus: (status) => `Du: ${lowerFirst(status)}`,
    tapToAddNote: "tippen für eine Notiz",
    tapToChange: "tipp auf deinen Kreis zum Ändern",
    youFree: (time) => `Du: frei bis ${time}`,
    yourStatusLabel: (status, note, freeTill) =>
      `Dein Status: ${status}${freeTill !== null ? `, frei bis ${freeTill}` : ""}${note !== null ? `, Notiz „${note}“` : ""}. Ändern`,
    ghostMode: "Geistmodus",

    everyone: "Alle",
    friends: "Freunde",
    groups: "Gruppen",
    filterLabel: "Zeigen",

    friendLabel: (name, place, note, freeTill) =>
      `${name}, an der Uni${freeTill !== null ? `, frei bis ${freeTill}` : ""}${place !== null ? `, ${place}` : ""}${note !== null ? `. Notiz: ${note}` : ""}`,
    // Short on purpose: it shares the line with the building, e.g. "Bibliothek (J)".
    justArrived: "gerade da",
    freeTill: (time) => `frei bis ${time}`,
    ping: (name) => `${name} anpingen`,

    atUniNow: "Jetzt an der Uni",
    nobodyHereYet: "Noch niemand da.",
    noFriendsYet: "Noch keine Freunde",
    noFriendsYetText: "Füg jemanden mit dem Freundescode hinzu, um die Person hier zu sehen.",
    ghostHidesFriends: "Freunde und Gruppen sind ausgeblendet",
    ghostHidesFriendsText: "Du bist im Geistmodus, also siehst du deine Freunde und Gruppen auch nicht. Schalte den Geistmodus in den Einstellungen aus, um sie zu sehen. „Alle“ funktioniert weiter, mit anonymen Avataren.",
    noGroupsYet: "Noch keine Gruppen",
    noGroupsYetText: "Tritt einer Gruppe mit ihrem Einladungscode bei oder gründe eine.",
    joinOrStartGroup: "Gruppe beitreten oder gründen",
    waitingFor: (names) => `Warte auf ${names}`,
    seeFriendsByName: "Sieh deine Freunde mit Namen",
    quietInHere: "Hier ist es noch ruhig",
    onceTheyAccept: "Sobald sie annehmen, seht ihr euch hier.",
    inviteToSee: "Lade deine Leute ein, um sie hier zu sehen.",
    inviteFriends: "Leute einladen",
    loadPlansError: "Pläne konnten nicht geladen werden. Zum Neuladen nach unten ziehen.",

    yourStatus: "Dein Status",
    yourStatusSubtitle: "Die Erkennung setzt ihn für dich. Ändere ihn, wenn er falsch ist.",
    atUniText: "Deine Freunde sehen, dass du da bist und seit wann.",
    notAtUniText: "Bis die Erkennung merkt, dass du ankommst.",
    ghostModeTitle: "Geistmodus",
    ghostModeText: "Für alle Gruppen versteckt. Es wird nichts gesendet.",
    saving: "Wird gespeichert…",
    noteForFriends: "Notiz für deine Freunde",
    notePlaceholder: "z. B. bis 15 Uhr in der Bibliothek",
    noteIdea1: "Mensa um 12?",
    noteIdea2: "in der Bibliothek",
    noteIdea3: "ab 14 Uhr frei",
    noteIdea4: "Prüfungsmodus",
    noteGone: "Verschwindet, wenn du den Campus verlässt, oder um Mitternacht.",
    removeNote: "Entfernen",
    postNote: "Notiz posten",
    imFree: "Ich hab Zeit",
    imFreeText: "Deine Freunde sehen „frei bis …“ bei deinem Namen. Endet von selbst.",
    freeFor: (minutes) => (minutes < 60 ? `${minutes} Min.` : minutes === 60 ? "1 Stunde" : `${minutes / 60} Stunden`),
    freeForLabel: (minutes) =>
      `Zeit für ${minutes < 60 ? `${minutes} Minuten` : minutes === 60 ? "1 Stunde" : `${minutes / 60} Stunden`}`,
    youreFreeTill: (time) => `Frei bis ${time}`,
    notFreeAnymore: "Doch keine Zeit",

    loadGroupError: "Deine Gruppe konnte nicht geladen werden. Prüf deine Verbindung und versuch es noch mal.",
    loadFriendsError: "Deine Freunde konnten nicht geladen werden. Prüf deine Verbindung und versuch es noch mal.",
    loadStatusError: "Dein Status konnte nicht geladen werden. Prüf deine Verbindung und versuch es noch mal.",
    saveStatusError: "Dein Status konnte nicht gespeichert werden. Prüf deine Verbindung und versuch es noch mal.",
    statusNotChanged:
      "Dein Status wurde nicht geändert: Der Geistmodus ist an, oder du bist nicht mehr angemeldet.",
    saveNoteError: "Deine Notiz konnte nicht gespeichert werden. Prüf deine Verbindung und versuch es noch mal.",
    notesOnlyAtUni: "Notizen gibt es nur, während du an der Uni bist.",
    saveFreeError: "Konnte nicht gespeichert werden. Prüf deine Verbindung und versuch es noch mal.",
    freeOnlyAtUni: "„Ich hab Zeit“ gibt es nur, während du an der Uni bist.",
  },
});
