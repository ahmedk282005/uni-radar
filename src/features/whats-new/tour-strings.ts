import type { TourCard } from "./tours";

// The German words for every "What's new" card (#154), by card id. The English ones stay in
// tours.ts, where a new tour is written; tours.test.ts fails when a card has no German here,
// so a new card can't ship half-translated. Points are in the same order as in tours.ts.
export type GermanCard = { title: string; text?: string; webText?: string; points?: string[] };

export const GERMAN_TOUR_CARDS: Record<string, GermanCard> = {
  radar: {
    title: "Dein neues Radar",
    text: "Du bist in der Mitte, und Freunde an der Uni tauchen um dich herum auf. Wer in einer Gruppe ist, siehst du, wenn du sie unter „Gruppen“ öffnest. Der runde Radar-Knopf bringt dich immer zurück.",
  },
  "notes-plans": {
    title: "Notizen und Pläne",
    text: "Tipp auf deinen Kreis, um eine Notiz hinzuzufügen, etwa „Bibliothek, 2. Stock“. Lust auf Gesellschaft? „+ Neuer Plan“ fragt deine Gruppe, und sie antwortet mit einem Tipp.",
  },
  notifications: {
    title: "Jetzt mit Mitteilungen",
    points: [
      "Neue Pläne, direkt aus der Mitteilung beantwortet.",
      "Tipp auf der Gruppenseite auf die Glocke einer Person, um zu hören, wenn sie ankommt. Dein Schalter ist in den Einstellungen.",
      "Tipp auf die Hand neben jemandem an der Uni, um zu winken oder „Kaffee?“ zu fragen.",
    ],
  },
  qr: {
    title: "Mit QR-Code einladen",
    text: "Freunde neben dir? Öffne eine Gruppe, tipp auf „QR-Code zeigen“, und sie scannen ihn zum Beitreten. Um den Code von jemandem zu scannen, tipp unter „Gruppen“ auf „QR-Code scannen“.",
    webText: "Freunde neben dir? Öffne eine Gruppe, tipp auf „QR-Code zeigen“, und sie scannen ihn mit der Kamera ihres Handys zum Beitreten.",
  },
  extras: {
    title: "Noch ein paar Dinge",
    points: [
      "Zieh ein Fenster nach unten, um es zu schließen.",
      "Knöpfe vibrieren kurz, wenn du sie drückst.",
      "Updates kommen jetzt schon beim ersten Öffnen der App.",
      "„Mein Gebäude zeigen“ (Einstellungen → Standort) zeigt Freunden, in welchem Gebäude du bist. Aus, bis du es einschaltest.",
    ],
  },
  mensa: {
    title: "Mensa-Speiseplan von heute",
    text: "Der neue Tab „Mensa“ zeigt die heutigen Gerichte der TUHH-Mensa mit Studierendenpreisen, den Rest der Woche einen Tipp entfernt. Allergene stehen bei jedem Gericht unter „Allergene und Kennzeichen“.",
  },
  wallet: {
    title: "Bibliotheksausweis im Handy",
    text: "Tipp deine TUB-Bibliotheksausweisnummer in den neuen Tab „Wallet“ und zeig den Barcode in der Bibliothek. Deine Immatrikulationsbescheinigung als PDF passt auch hinein. Beides bleibt auf deinem Handy und wird nie hochgeladen.",
    webText:
      "Tipp deine TUB-Bibliotheksausweisnummer in den neuen Tab „Wallet“ und zeig den Barcode in der Bibliothek. Deine Immatrikulationsbescheinigung als PDF passt auch hinein. Beides bleibt auf diesem Handy und wird nie hochgeladen.",
  },
  campus: {
    title: "Wer auf dem Campus ist",
    text: "Unter dem Radar siehst du jetzt, wie viele Leute mit Campus Radar gerade an der TUHH sind, nicht nur deine Freunde. Niemand wird genannt, und der Geistmodus wird nie mitgezählt. Lieber nicht mitgezählt werden? Einstellungen → Privatsphäre.",
  },
  friends: {
    title: "Freunde, ganz ohne Gruppe",
    text: "Jemand außerhalb deiner Gruppen? Öffne „Gruppen“, tipp auf „+ Freund hinzufügen“ und teil deinen Freundescode, Link oder QR-Code. Die Person bekommt eine Anfrage und entscheidet. Sobald sie annimmt, seht ihr beide, wann der andere an der Uni ist.",
  },
  everyone: {
    title: "Alle an der TUHH",
    text: "Das Radar öffnet jetzt mit „Alle“: wer gerade an der TUHH ist. Bekannte siehst du mit Namen, alle anderen als Tier-Avatare, nie mit Namen. „Freunde“ und „Meine Gruppen“ grenzen es ein. Avatar wählen oder bei „Alle“ aussteigen: Einstellungen → Privatsphäre.",
  },
  map: {
    title: "Die Campuskarte",
    text: "Tipp unter dem Radar auf der Campus-Karte auf „Karte“, um zu sehen, wie viele Leute gerade in jedem TUHH-Gebäude sind. Nur Zahlen, niemand mit Namen. Du zählst in einem Gebäude mit, wenn „Mein Gebäude zeigen“ an ist (Einstellungen → Standort).",
  },
  events: {
    title: "Was an der TUHH los ist",
    text: "Der Tab „Mensa“ heißt jetzt Campus: Unter „Events“ steht, was an der TUHH los ist (von AStA und TUHH), der Speiseplan ist einen Tipp entfernt. Tipp auf „Ich bin dabei“, damit Freunde es sehen. Gehen Freunde heute zu einem Event, zeigt es das Radar.",
  },  timetable: {
    title: "Dein Stundenplan im Wallet",
    text: "Füge einmal deinen Stundenplan aus TUNE hinzu, dann zeigt das Wallet deine Vorlesungen und Gruppenübungen Tag für Tag, nur auf deinem Handy. Ein Tipp auf einen Kurs öffnet deine Kurse in Stud.IP mit den Dateien. Auch Stud.IP und TUNE haben dort jetzt Knöpfe.",
  },
  "event-sources": {
    title: "Mehr Events",
    text: "Unter Campus → Events gibt es jetzt auch den Kalender der TUHH (Vorträge, Workshops, Ausstellungen) und die Events der Fachschaftsräte und der Kino-AG. Tipp über der Liste auf AStA oder TUHH für nur diese, oder auf Alle.",
  },
  "campus-live": {
    title: "Gerade auf dem Campus, live",
    text: "An der Uni? Tipp auf der Campus-Karte so oft du willst auf „Bin da“: Dein Avatar schwebt auf dem Radar aller hoch. Wähl deine Stimmung, sieh, wer wann in die Mensa will, und wer zuerst da war 🌅. Volle Gebäude leuchten auf der Karte.",
  },
  "mensa-ratings": {
    title: "Bewerte die Mensa",
    text: "In der Mensa gegessen? Gib dem Gericht von heute 1 bis 5 Sterne unter Campus → Mensa. Alle sehen den Durchschnitt, niemand sieht, wer wie bewertet hat. Kommt ein Gericht wieder, steht dabei, wie es beim letzten Mal ankam.",
  },
  "calmer-radar": {
    title: "Ein neues Radar",
    text: "Ein Schalter oben: Alle, Freunde oder Gruppen. Die große Zahl sagt, wie viele da sind. Pläne wischst du unter dem Radar zur Seite, Teilen und Melden stehen hinter „⋯“. „Bin da“ ist der weiße Knopf am Radar. Tipps kommen einzeln.",
  },
  "profile-photo": {
    title: "Dein Foto auf dem Radar",
    text: "Füg unter Einstellungen → Profil → Foto ein Foto von dir hinzu, damit Freunde dich sofort erkennen. Nur deine Freunde und Gruppen sehen es. Bei Alle bleibst du ein Tier, und ohne Foto bleiben deine Initialen.",
  },
  "things-moved": {
    title: "Was jetzt wo ist",
    points: [
      "Campus: Mensa und Events in einem Schalter. Die Kalender stecken hinter „Alle ▾“.",
      "Mensa: eine Liste. Tipp auf ein Gericht für Preis, Allergene und Sterne.",
      "Einstellungen: eine aufgeräumte Liste mit klaren Abschnitten.",
    ],
  },
  "tune-messages": {
    title: "Deine TUNE-Meldungen",
    text: "Neuer Prüfungsstatus in TUNE? Füg einmal deinen privaten TUNE-Feed-Link in der Wallet unter TUNE hinzu, und dein Handy sagt dir Bescheid. Der Link bleibt auf deinem Handy. Wann nachgeschaut wird, entscheidet dein Handy, also kann eine Mitteilung später kommen.",
  },
};

// The card in German, or as it is when a translation is missing (tours.test.ts catches that).
export function germanCard(card: TourCard): TourCard {
  const german = GERMAN_TOUR_CARDS[card.id];
  if (german === undefined) {
    return card;
  }
  return {
    ...card,
    title: german.title,
    text: german.text ?? card.text,
    webText: german.webText ?? card.webText,
    points: card.points?.map((point, index) => ({ ...point, text: german.points?.[index] ?? point.text })),
  };
}
