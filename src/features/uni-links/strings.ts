import { defineStrings } from "@/lib/i18n/strings";

// The Stud.IP and TUNE buttons (#228). The names themselves are the systems' own and aren't
// translated (uni-links.ts); `studip` and `tune` are what each button says under its name.
export const uniLinksStrings = defineStrings({
  en: {
    title: "TUHH",
    info: "Stud.IP and TUNE open in your browser, where you stay signed in. Campus Radar never sees your TUHH password.",
    studip: "Courses and files",
    tune: "Timetable, exams, grades",
    linkLabel: (name: string, what: string) => `${name}, ${what}`,
    opensInBrowser: "Opens in the browser",
    couldNotOpen: "Couldn't open the page",
  },
  de: {
    title: "TUHH",
    info: "Stud.IP und TUNE öffnen sich in deinem Browser, wo du angemeldet bleibst. Campus Radar sieht dein TUHH-Passwort nie.",
    studip: "Kurse und Dateien",
    tune: "Stundenplan, Prüfungen, Noten",
    linkLabel: (name, what) => `${name}, ${what}`,
    opensInBrowser: "Öffnet sich im Browser",
    couldNotOpen: "Die Seite konnte nicht geöffnet werden",
  },
});

