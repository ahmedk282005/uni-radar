import { defineStrings } from "@/lib/i18n/strings";

import type { LessonKind } from "./timetable";

// The course planner on the Wallet tab (#227): your courses and Gruppenübungen from TUNE.
export const timetableStrings = defineStrings({
  en: {
    title: "Timetable",
    info: "Your courses and Gruppenübungen from TUNE. Tap a course to open your courses in Stud.IP, where its files are.",
    staysHere: "Your timetable stays on this phone. It's never uploaded, and your friends can't see it.",
    addTimetable: "Add your timetable from TUNE",
    addButton: "Add timetable",

    // The sheet that adds or changes it
    sheetTitle: "Your timetable from TUNE",
    step1: "Open TUNE and sign in.",
    step2: "Go to My Studies → Schedule and export it as iCalendar (.ics).",
    step3: "If TUNE shows a link, copy it and paste it here: your timetable then stays up to date by itself. If it downloads a file, choose that file.",
    openTune: "Open TUNE",
    linkLabel: "Calendar link from TUNE",
    linkPlaceholder: "https://tune.tuhh.de/…",
    saveLink: "Add with link",
    or: "or",
    chooseFile: "Choose .ics file",
    linkIsPrivate: "The link works like a password: it stays on this phone, and only this phone reads your timetable with it.",

    // Changing it
    fromLink: (time: string) => `From your TUNE link · updated ${time}`,
    fromFile: (day: string) => `From a file · added ${day}`,
    updateNow: "Update now",
    replace: "Replace",
    remove: "Remove",
    removeTitle: "Remove your timetable?",
    removeText: "It's only saved on this phone. You can add it again any time.",
    change: "Change",
    changeLabel: "Change or remove your timetable",

    // The list
    today: "Today",
    tomorrow: "Tomorrow",
    weekdayShort: (day: number) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][day],
    noCourses: "No courses in the next two weeks.",
    now: "Now",
    lessonLabel: (title: string, from: string, to: string, room: string | null) =>
      `${title}, ${from} to ${to}${room === null ? "" : `, ${room}`}`,
    opensStudIp: "Opens your courses in Stud.IP",
    kind: (kind: LessonKind) =>
      ({
        lecture: "Lecture",
        exercise: "Exercise",
        groupExercise: "Gruppenübung",
        seminar: "Seminar",
        lab: "Lab",
        exam: "Exam",
      })[kind],

    // Problems
    notALink: "Paste the whole link, starting with https://",
    notACalendar: "That isn't a calendar. Export your schedule from TUNE as iCalendar (.ics).",
    noCoursesInFile: "There are no courses from today on in that calendar.",
    tooBig: "That file is too big for a timetable (over 5 MB).",
    linkRefused: "TUNE didn't accept the link. Copy a new one from TUNE.",
    linkFailed: "Couldn't load your timetable. Check your connection and try again.",
    couldNotRead: "Couldn't read that file. Try again.",
    oldTimetable: (time: string) => `Couldn't update it. This is your timetable from ${time}.`,
  },
  de: {
    title: "Stundenplan",
    info: "Deine Veranstaltungen und Gruppenübungen aus TUNE. Tipp auf eine Veranstaltung, um deine Veranstaltungen in Stud.IP mit ihren Dateien zu öffnen.",
    staysHere: "Dein Stundenplan bleibt auf diesem Handy. Er wird nie hochgeladen, und deine Freunde können ihn nicht sehen.",
    addTimetable: "Füg deinen Stundenplan aus TUNE hinzu",
    addButton: "Stundenplan hinzufügen",

    sheetTitle: "Dein Stundenplan aus TUNE",
    step1: "Öffne TUNE und melde dich an.",
    step2: "Geh zu Mein Studium → Stundenplan und exportier ihn als iCalendar (.ics).",
    step3: "Zeigt TUNE einen Link, kopier ihn und füg ihn hier ein: Dann bleibt dein Stundenplan von selbst aktuell. Lädt TUNE eine Datei herunter, wähl diese Datei aus.",
    openTune: "TUNE öffnen",
    linkLabel: "Kalender-Link aus TUNE",
    linkPlaceholder: "https://tune.tuhh.de/…",
    saveLink: "Mit Link hinzufügen",
    or: "oder",
    chooseFile: ".ics-Datei auswählen",
    linkIsPrivate: "Der Link funktioniert wie ein Passwort: Er bleibt auf diesem Handy, und nur dieses Handy liest damit deinen Stundenplan.",

    fromLink: (time) => `Aus deinem TUNE-Link · aktualisiert ${time}`,
    fromFile: (day) => `Aus einer Datei · hinzugefügt ${day}`,
    updateNow: "Jetzt aktualisieren",
    replace: "Ersetzen",
    remove: "Entfernen",
    removeTitle: "Stundenplan entfernen?",
    removeText: "Er ist nur auf diesem Handy gespeichert. Du kannst ihn jederzeit wieder hinzufügen.",
    change: "Ändern",
    changeLabel: "Stundenplan ändern oder entfernen",

    today: "Heute",
    tomorrow: "Morgen",
    weekdayShort: (day) => ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"][day],
    noCourses: "Keine Veranstaltungen in den nächsten zwei Wochen.",
    now: "Jetzt",
    lessonLabel: (title, from, to, room) => `${title}, ${from} bis ${to}${room === null ? "" : `, ${room}`}`,
    opensStudIp: "Öffnet deine Veranstaltungen in Stud.IP",
    kind: (kind) =>
      ({
        lecture: "Vorlesung",
        exercise: "Übung",
        groupExercise: "Gruppenübung",
        seminar: "Seminar",
        lab: "Praktikum",
        exam: "Prüfung",
      })[kind],

    notALink: "Füg den ganzen Link ein, mit https:// am Anfang.",
    notACalendar: "Das ist kein Kalender. Exportier deinen Stundenplan in TUNE als iCalendar (.ics).",
    noCoursesInFile: "In diesem Kalender gibt es ab heute keine Veranstaltungen.",
    tooBig: "Die Datei ist zu groß für einen Stundenplan (über 5 MB).",
    linkRefused: "TUNE hat den Link nicht angenommen. Kopier einen neuen aus TUNE.",
    linkFailed: "Dein Stundenplan konnte nicht geladen werden. Prüf deine Verbindung und versuch es noch mal.",
    couldNotRead: "Die Datei konnte nicht gelesen werden. Versuch es noch mal.",
    oldTimetable: (time) => `Aktualisieren hat nicht geklappt. Das ist dein Stundenplan von ${time}.`,
  },
});
