import { defineStrings } from "@/lib/i18n/strings";

// The tips on the radar (#16) and the "How Campus Radar works" page. A file of its own next to
// strings.ts (welcome and intro), because these are long.
export const guideStrings = defineStrings({
  en: {
    tipYou:
      "You're in the middle of the radar. Tap your circle to change your status by hand or add a note like “library, 2nd floor”.",
    tipHere: "Green means at uni right now. Only friends who are here show up on the radar.",
    tipPlan: "Want company? Tap “New plan”, like “Mensa in 20 min”, and your friends answer “I'm in”.",
    tipPosition: (position: number, total: number) => `Tip ${position} of ${total}`,
    skipTips: "Skip tips",
    showTipsAgain: "Show the tips on the radar again",

    whoTitle: "Who's at uni",
    whoText:
      "The radar shows who is at uni right now: on the rings around you, and listed below, latest arrival first. The chips under it go from wide to close: Everyone (everyone at TUHH), Friends, and My groups, which you can narrow down to one group. People who aren't there don't show up; the Groups tab shows who is in each group. A status that hasn't been refreshed for 12 hours counts as “Unknown” rather than at uni (for example when a phone died on campus).",
    everyoneTitle: "Everyone",
    everyoneText:
      "The radar opens on Everyone: who is at TUHH right now, not just your friends. People you know show with their name, everyone else as an animal avatar, never a name. The card under the radar counts them all, and its “Map” button shows how many are in each building (only people who share their building; nobody named). Ghost mode is never counted. Pick your avatar, or leave Everyone, in Settings → Privacy.",
    statusTitle: "Your status",
    statusText:
      "With automatic detection on, your status changes when you arrive at and leave the TUHH campus, even with the app closed. You can always tap your circle in the middle of the radar to change it by hand.",
    statusTextWeb:
      "On iPhone, the Shortcuts app can set your status when you arrive and leave (Settings → Location). You can always tap your circle in the middle of the radar to change it by hand.",
    notesTitle: "Notes",
    notesText:
      "While you're at uni, tap your circle on the radar to add a short note, like “library, 2nd floor”. It disappears when you leave campus and isn't shown the next day.",
    plansTitle: "Plans",
    plansText:
      "“New plan” (next to Plans on the radar) asks one group who's up for Mensa, coffee or studying, now or a bit later. Friends answer “I'm in” or “Not today”. A plan disappears an hour after its time.",
    eventsTitle: "Events",
    eventsText:
      "Campus → Events shows what's on at TUHH, from the AStA's public calendar. Tap “I'm going” and your groups and friends see your name there (everyone else only sees how many are going). When some of them are going to something today, the radar says so in one line. Events and who was going are deleted a day after the event.",
    mensaTitle: "Mensa",
    mensaText:
      "Campus → Mensa shows today's menu at the Mensa Harburg with student prices, and the rest of the week one tap away. After 15:00 it opens on tomorrow. Tap “Allergens and labels” under a dish for the details, and check at the counter if you have an allergy.",
    groupsTitle: "Groups and friends",
    groupsText:
      "You only see people who share a group with you, or who are your friends. Share a group's invite code from the Groups tab; anyone in a group can rename it or make a new code. For someone outside your groups, tap “Add a friend” there and share your friend code: they get a request, and once they accept, you both see each other. Either of you can remove the other at any time.",
    privacyTitle: "Privacy",
    privacyText:
      "Your position never leaves your phone: it only works out “on campus or not” and, if you turn on “Show my building”, which campus building you're in (building outlines © OpenStreetMap contributors). There is no history. Ghost mode (Settings → Privacy) hides you from everyone and sends nothing while it's on.",
    privacyTextWeb:
      "Your position never leaves your phone: it only works out “on campus or not”. There is no history. Ghost mode (Settings → Privacy) hides you from everyone and sends nothing while it's on.",
  },
  de: {
    tipYou:
      "Du bist in der Mitte des Radars. Tipp auf deinen Kreis, um deinen Status von Hand zu ändern oder eine Notiz wie „Bibliothek, 2. Stock“ hinzuzufügen.",
    tipHere: "Grün heißt: gerade an der Uni. Auf dem Radar erscheinen nur Freunde, die da sind.",
    tipPlan: "Lust auf Gesellschaft? Tipp auf „Neuer Plan“, etwa „Mensa in 20 Min.“, und deine Freunde antworten „Bin dabei“.",
    tipPosition: (position, total) => `Tipp ${position} von ${total}`,
    skipTips: "Tipps überspringen",
    showTipsAgain: "Tipps auf dem Radar noch mal zeigen",

    whoTitle: "Wer an der Uni ist",
    whoText:
      "Das Radar zeigt, wer gerade an der Uni ist: auf den Ringen um dich herum und darunter in einer Liste, die zuletzt Angekommenen zuerst. Die Chips darunter gehen von weit zu nah: Alle (alle an der TUHH), Freunde und Meine Gruppen, das du auf eine Gruppe eingrenzen kannst. Wer nicht da ist, erscheint nicht; wer in welcher Gruppe ist, steht im Tab „Gruppen“. Ein Status, der seit 12 Stunden nicht aktualisiert wurde, gilt als „Unbekannt“ statt an der Uni (zum Beispiel, wenn ein Akku auf dem Campus leer war).",
    everyoneTitle: "Alle",
    everyoneText:
      "Das Radar öffnet mit „Alle“: wer gerade an der TUHH ist, nicht nur deine Freunde. Leute, die du kennst, siehst du mit Namen, alle anderen als Tier-Avatar, nie mit Namen. Die Karte unter dem Radar zählt alle, und ihr Knopf „Karte“ zeigt, wie viele in jedem Gebäude sind (nur Leute, die ihr Gebäude teilen; niemand mit Namen). Der Geistmodus wird nie mitgezählt. Deinen Avatar wählen oder bei „Alle“ aussteigen kannst du unter Einstellungen → Privatsphäre.",
    statusTitle: "Dein Status",
    statusText:
      "Mit automatischer Erkennung ändert sich dein Status, wenn du auf dem TUHH-Campus ankommst und ihn verlässt, auch wenn die App geschlossen ist. Du kannst jederzeit auf deinen Kreis in der Mitte des Radars tippen und ihn von Hand ändern.",
    statusTextWeb:
      "Auf dem iPhone kann die Kurzbefehle-App deinen Status setzen, wenn du ankommst und gehst (Einstellungen → Standort). Du kannst jederzeit auf deinen Kreis in der Mitte des Radars tippen und ihn von Hand ändern.",
    notesTitle: "Notizen",
    notesText:
      "Während du an der Uni bist, tipp auf deinen Kreis im Radar und füg eine kurze Notiz hinzu, etwa „Bibliothek, 2. Stock“. Sie verschwindet, wenn du den Campus verlässt, und wird am nächsten Tag nicht mehr gezeigt.",
    plansTitle: "Pläne",
    plansText:
      "„Neuer Plan“ (neben „Pläne“ auf dem Radar) fragt eine Gruppe, wer Lust auf Mensa, Kaffee oder Lernen hat, jetzt oder etwas später. Freunde antworten „Bin dabei“ oder „Heute nicht“. Ein Plan verschwindet eine Stunde nach seiner Uhrzeit.",
    eventsTitle: "Events",
    eventsText:
      "Campus → Events zeigt, was an der TUHH los ist, aus dem öffentlichen Kalender des AStA. Tipp auf „Ich bin dabei“, dann sehen deine Gruppen und Freunde dort deinen Namen (alle anderen nur, wie viele dabei sind). Wenn welche von ihnen heute zu etwas gehen, steht das in einer Zeile auf dem Radar. Events und wer dabei war werden einen Tag nach dem Event gelöscht.",
    mensaTitle: "Mensa",
    mensaText:
      "Campus → Mensa zeigt den heutigen Speiseplan der Mensa Harburg mit Studierendenpreisen, den Rest der Woche einen Tipp entfernt. Ab 15 Uhr öffnet er mit morgen. Tipp unter einem Gericht auf „Allergene und Kennzeichen“ für die Details und frag bei einer Allergie an der Ausgabe nach.",
    groupsTitle: "Gruppen und Freunde",
    groupsText:
      "Du siehst nur Leute, die mit dir in einer Gruppe sind oder deine Freunde sind. Teil den Einladungscode einer Gruppe im Tab „Gruppen“; alle in einer Gruppe können sie umbenennen oder einen neuen Code erstellen. Für jemanden außerhalb deiner Gruppen tipp dort auf „Freund hinzufügen“ und teil deinen Freundescode: Die Person bekommt eine Anfrage, und sobald sie annimmt, seht ihr euch gegenseitig. Ihr könnt euch jederzeit wieder entfernen.",
    privacyTitle: "Privatsphäre",
    privacyText:
      "Dein Standort verlässt nie dein Handy: Es rechnet nur aus, ob du auf dem Campus bist und, wenn du „Mein Gebäude zeigen“ einschaltest, in welchem Campusgebäude (Gebäudeumrisse © OpenStreetMap-Mitwirkende). Es gibt keinen Verlauf. Der Geistmodus (Einstellungen → Privatsphäre) versteckt dich vor allen und sendet nichts, solange er an ist.",
    privacyTextWeb:
      "Dein Standort verlässt nie dein Handy: Es rechnet nur aus, ob du auf dem Campus bist. Es gibt keinen Verlauf. Der Geistmodus (Einstellungen → Privatsphäre) versteckt dich vor allen und sendet nichts, solange er an ist.",
  },
});
