import { defineStrings } from "@/lib/i18n/strings";

// The TUHH campus map (#125): numbers per building, never names.
export const campusMapStrings = defineStrings({
  en: {
    total: (count: number) =>
      count === 0
        ? "Nobody at TUHH right now"
        : count === 1
          ? "1 person at TUHH right now"
          : `${count} people at TUHH right now`,
    somewhere: (count: number) => `${count} somewhere on campus`,
    people: (count: number) =>
      count === 0 ? "Nobody here right now" : count === 1 ? "1 person here right now" : `${count} people here right now`,
    buildingPeople: (name: string, people: string) => `${name}: ${people}`,
    counting: "Counting who's on campus…",
    osmCredit: "© OpenStreetMap contributors",
    infoTitle: "Campus map",
    info1:
      "How many people using Campus Radar are in each TUHH building right now. Nobody is named and nobody is drawn as a dot: only numbers.",
    info2:
      "A building only counts people who share their building (Settings → Location → “Show my building”). Everyone else at uni is “somewhere on campus”.",
    info3: "Ghost mode is never counted, and nor is anyone who turned off “Show me in Everyone”.",
    couldNotLoad: "Couldn't load the campus map's numbers.",
    loadError: "Couldn't load the campus map's numbers. Check your connection and try again.",
  },
  de: {
    total: (count) =>
      count === 0
        ? "Gerade niemand an der TUHH"
        : count === 1
          ? "Gerade 1 Person an der TUHH"
          : `Gerade ${count} Leute an der TUHH`,
    somewhere: (count) => `${count} irgendwo auf dem Campus`,
    people: (count) =>
      count === 0 ? "Gerade niemand hier" : count === 1 ? "Gerade 1 Person hier" : `Gerade ${count} Leute hier`,
    buildingPeople: (name, people) => `${name}: ${people}`,
    counting: "Zählt, wer auf dem Campus ist …",
    osmCredit: "© OpenStreetMap-Mitwirkende",
    infoTitle: "Campuskarte",
    info1:
      "Wie viele Leute mit Campus Radar gerade in jedem TUHH-Gebäude sind. Niemand wird genannt und niemand als Punkt gezeigt: nur Zahlen.",
    info2:
      "Ein Gebäude zählt nur Leute, die ihr Gebäude teilen (Einstellungen → Standort → „Mein Gebäude zeigen“). Alle anderen an der Uni sind „irgendwo auf dem Campus“.",
    info3: "Der Geistmodus wird nie mitgezählt, und auch niemand, der „Mich bei ‚Alle‘ zeigen“ ausgeschaltet hat.",
    couldNotLoad: "Die Zahlen der Campuskarte konnten nicht geladen werden.",
    loadError: "Die Zahlen der Campuskarte konnten nicht geladen werden. Prüf deine Verbindung und versuch es noch mal.",
  },
});
