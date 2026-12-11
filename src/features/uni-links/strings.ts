import { defineStrings } from "@/lib/i18n/strings";

// The Stud.IP, TUNE (#228) and SOGo (#292) buttons. The names themselves are the systems' own and
// aren't translated (uni-links.ts); `studip`, `tune` and `sogo` are what each button says under its
// name: one or two words, because three buttons share one row.
export const uniLinksStrings = defineStrings({
  en: {
    title: "TUHH",
    info: "Stud.IP (courses and files), TUNE (timetable, exams, grades) and SOGo (your TUHH email) open in your browser, where you stay signed in. Campus Radar never sees your TUHH password.",
    studip: "Courses",
    tune: "Exams, grades",
    sogo: "Email",
    linkLabel: (name: string, what: string) => `${name}, ${what}`,
    opensInBrowser: "Opens in the browser",
    couldNotOpen: "Couldn't open the page",
  },
  de: {
    title: "TUHH",
    info: "Stud.IP (Kurse und Dateien), TUNE (Stundenplan, Prüfungen, Noten) und SOGo (deine TUHH-Mails) öffnen sich in deinem Browser, wo du angemeldet bleibst. Campus Radar sieht dein TUHH-Passwort nie.",
    studip: "Kurse",
    tune: "Prüfungen, Noten",
    sogo: "E-Mail",
    linkLabel: (name, what) => `${name}, ${what}`,
    opensInBrowser: "Öffnet sich im Browser",
    couldNotOpen: "Die Seite konnte nicht geöffnet werden",
  },
});

