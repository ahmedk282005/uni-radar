import {
  calendarLink,
  daysAhead,
  decodeCalendarBytes,
  defaultDay,
  hostOf,
  isCalendarText,
  isRunning,
  lessonKind,
  lessonsFromCalendar,
  lessonsOn,
  mergeLessons,
  needsRefresh,
  studIpLink,
  timetableDays,
  type Lesson,
} from "./timetable";

// Made-up courses, shaped like a campus system's timetable export: German times with a zone,
// one weekly lecture with a cancelled date, single Gruppenübung dates, an all-day holiday.
const CALENDAR = [
  "BEGIN:VCALENDAR",
  "VERSION:2.0",
  "PRODID:-//Test//Timetable//DE",
  "BEGIN:VEVENT",
  "UID:lecture-1",
  "SUMMARY:Mathematik II (Vorlesung)",
  "LOCATION:Audimax 1",
  "DTSTART;TZID=Europe/Berlin:20261207T081500",
  "DTEND;TZID=Europe/Berlin:20261207T094500",
  "RRULE:FREQ=WEEKLY;COUNT=8",
  "EXDATE;TZID=Europe/Berlin:20261221T081500",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "UID:group-1",
  "SUMMARY:Mathematik II - Gruppenübung 3",
  "LOCATION:H - 0.16",
  "DTSTART;TZID=Europe/Berlin:20261210T121500",
  "DTEND;TZID=Europe/Berlin:20261210T134500",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "UID:group-2",
  "SUMMARY:Mathematik II - Gruppenübung 3",
  "LOCATION:H - 0.16",
  "DTSTART;TZID=Europe/Berlin:20261217T121500",
  "DTEND;TZID=Europe/Berlin:20261217T134500",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "UID:holiday",
  "SUMMARY:Vorlesungsfreie Zeit",
  "DTSTART;VALUE=DATE:20261223",
  "DTEND;VALUE=DATE:20270104",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "UID:old",
  "SUMMARY:Last week's lab",
  "DTSTART;TZID=Europe/Berlin:20261201T100000",
  "DTEND;TZID=Europe/Berlin:20261201T120000",
  "END:VEVENT",
  "END:VCALENDAR",
].join("\r\n");

// Daytime German times: the same day whether the tests run in UTC (CI) or in Germany.
const WEDNESDAY_9 = new Date("2026-12-09T09:00:00+01:00");

function lesson(id: string, start: string, end: string, title = "Course"): Lesson {
  return { id, title, location: null, start: new Date(start).getTime(), end: new Date(end).getTime(), link: null };
}

function utf8(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

function utf16(text: string, littleEndian: boolean, withMark: boolean): Uint8Array {
  const bytes: number[] = withMark ? (littleEndian ? [0xff, 0xfe] : [0xfe, 0xff]) : [];
  for (let i = 0; i < text.length; i++) {
    const unit = text.charCodeAt(i);
    bytes.push(...(littleEndian ? [unit & 0xff, unit >> 8] : [unit >> 8, unit & 0xff]));
  }
  return Uint8Array.from(bytes);
}

describe("decodeCalendarBytes", () => {
  const text = "BEGIN:VCALENDAR\r\nSUMMARY:Gruppenübung Strömungsmechanik 🌊\r\nEND:VCALENDAR";

  it("reads UTF-8, with or without a byte-order mark", () => {
    expect(decodeCalendarBytes(utf8(text))).toBe(text);
    expect(decodeCalendarBytes(Uint8Array.from([0xef, 0xbb, 0xbf, ...utf8(text)]))).toBe(text);
  });

  it("reads UTF-16 both ways round, with or without a mark", () => {
    expect(decodeCalendarBytes(utf16(text, true, true))).toBe(text);
    expect(decodeCalendarBytes(utf16(text, false, true))).toBe(text);
    expect(decodeCalendarBytes(utf16(text, true, false))).toBe(text);
    expect(decodeCalendarBytes(utf16(text, false, false))).toBe(text);
  });

  it("turns broken bytes into a replacement character instead of failing", () => {
    expect(decodeCalendarBytes(Uint8Array.from([0x41, 0xc3, 0x41, 0xff, 0x42]))).toBe("A�A�B");
  });

  it("reads a big file", () => {
    const big = "BEGIN:VCALENDAR\r\n" + "SUMMARY:Übung\r\n".repeat(20000);
    expect(decodeCalendarBytes(utf8(big))).toBe(big);
  });
});

describe("isCalendarText", () => {
  it("wants a calendar with at least one entry", () => {
    expect(isCalendarText(CALENDAR)).toBe(true);
    expect(isCalendarText("BEGIN:VCALENDAR\r\nEND:VCALENDAR")).toBe(false);
    expect(isCalendarText("<html>Sign in to TUNE</html>")).toBe(false);
  });
});

describe("lessonsFromCalendar", () => {
  const lessons = lessonsFromCalendar(CALENDAR, WEDNESDAY_9);

  it("reads every date from today on, leaving out past dates, cancelled dates and all-day entries", () => {
    expect(lessons.map((l) => [l.title, new Date(l.start).toISOString()])).toEqual([
      ["Mathematik II - Gruppenübung 3", "2026-12-10T11:15:00.000Z"],
      ["Mathematik II (Vorlesung)", "2026-12-14T07:15:00.000Z"],
      ["Mathematik II - Gruppenübung 3", "2026-12-17T11:15:00.000Z"],
      ["Mathematik II (Vorlesung)", "2026-12-28T07:15:00.000Z"],
      ["Mathematik II (Vorlesung)", "2027-01-04T07:15:00.000Z"],
      ["Mathematik II (Vorlesung)", "2027-01-11T07:15:00.000Z"],
      ["Mathematik II (Vorlesung)", "2027-01-18T07:15:00.000Z"],
      ["Mathematik II (Vorlesung)", "2027-01-25T07:15:00.000Z"],
    ]);
  });

  it("keeps the room and the end time", () => {
    const [group] = lessons;
    expect(group.location).toBe("H - 0.16");
    expect(new Date(group.end).toISOString()).toBe("2026-12-10T12:45:00.000Z");
  });

  it("keeps today's earlier courses, so today's list stays whole", () => {
    const monday = lessonsFromCalendar(CALENDAR, new Date("2026-12-14T15:00:00+01:00"));
    expect(monday[0].title).toBe("Mathematik II (Vorlesung)");
    expect(new Date(monday[0].start).toISOString()).toBe("2026-12-14T07:15:00.000Z");
  });

  it("gives every date its own id", () => {
    expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length);
  });
});

describe("mergeLessons", () => {
  const december = [lesson("a", "2026-12-10T10:00:00+01:00", "2026-12-10T12:00:00+01:00", "Old December")];
  const january = [lesson("b", "2027-01-12T10:00:00+01:00", "2027-01-12T12:00:00+01:00", "January")];

  it("replaces the days the new file covers and keeps the rest", () => {
    const fresh = [lesson("c", "2026-12-10T14:00:00+01:00", "2026-12-10T16:00:00+01:00", "New December")];
    expect(mergeLessons([...december, ...january], fresh).map((l) => l.title)).toEqual(["New December", "January"]);
  });

  it("keeps everything when the new file has no courses", () => {
    expect(mergeLessons(december, [])).toEqual(december);
  });
});

describe("calendarLink", () => {
  it("accepts an https link, also as webcal:// and with spaces from copying", () => {
    expect(calendarLink(" https://tune.tuhh.de/qisserver/pages/cm/exa/timetable/export.faces?user=1&hash=abc ")).toBe(
      "https://tune.tuhh.de/qisserver/pages/cm/exa/timetable/export.faces?user=1&hash=abc",
    );
    expect(calendarLink("webcal://tune.tuhh.de/cal.ics")).toBe("https://tune.tuhh.de/cal.ics");
    expect(calendarLink("https://tune.tuhh.de/cal\n.ics")).toBe("https://tune.tuhh.de/cal.ics");
  });

  it("refuses anything that isn't an https link", () => {
    expect(calendarLink("http://tune.tuhh.de/cal.ics")).toBeNull();
    expect(calendarLink("Mathematik II")).toBeNull();
    expect(calendarLink("https://localhost/cal.ics")).toBeNull();
    expect(calendarLink("")).toBeNull();
  });
});

describe("hostOf", () => {
  it("finds the host of an https link", () => {
    expect(hostOf("https://E-Learning.tuhh.de/dispatch.php")).toBe("e-learning.tuhh.de");
    expect(hostOf("https://tune.tuhh.de")).toBe("tune.tuhh.de");
    expect(hostOf("https://tune.tuhh.de:443?x=1")).toBe("tune.tuhh.de");
    expect(hostOf("ftp://tune.tuhh.de/")).toBeNull();
  });
});

describe("needsRefresh", () => {
  it("fetches a calendar link again after six hours", () => {
    const now = new Date("2026-12-09T12:00:00Z");
    expect(needsRefresh(now.getTime() - 5 * 3600 * 1000, now)).toBe(false);
    expect(needsRefresh(now.getTime() - 6 * 3600 * 1000, now)).toBe(true);
  });
});

describe("days and the day to open on", () => {
  const lessons = [
    lesson("wed-1", "2026-12-09T08:00:00+01:00", "2026-12-09T09:30:00+01:00"),
    lesson("wed-2", "2026-12-09T14:00:00+01:00", "2026-12-09T15:30:00+01:00"),
    lesson("thu", "2026-12-10T12:15:00+01:00", "2026-12-10T13:45:00+01:00"),
    lesson("mon", "2026-12-14T08:15:00+01:00", "2026-12-14T09:45:00+01:00"),
    lesson("far", "2027-01-11T08:15:00+01:00", "2027-01-11T09:45:00+01:00"),
  ];

  it("lists the days with courses in the next two weeks", () => {
    expect(timetableDays(lessons, WEDNESDAY_9)).toEqual(["2026-12-09", "2026-12-10", "2026-12-14"]);
  });

  it("opens on today while a course is still to come", () => {
    const days = timetableDays(lessons, WEDNESDAY_9);
    expect(defaultDay(lessons, days, WEDNESDAY_9)).toBe("2026-12-09");
  });

  it("opens on the next day with courses once today's are over", () => {
    const evening = new Date("2026-12-09T16:00:00+01:00");
    const days = timetableDays(lessons, evening);
    expect(defaultDay(lessons, days, evening)).toBe("2026-12-10");
  });

  it("has nothing to open on in a week without courses", () => {
    const holidays = new Date("2026-12-24T10:00:00+01:00");
    expect(defaultDay(lessons, timetableDays(lessons, holidays), holidays)).toBeNull();
  });

  it("counts days ahead in calendar days, also across the change to summer time", () => {
    expect(daysAhead("2026-12-09", WEDNESDAY_9)).toBe(0);
    expect(daysAhead("2026-12-10", WEDNESDAY_9)).toBe(1);
    expect(daysAhead("2026-12-16", WEDNESDAY_9)).toBe(7);
    expect(daysAhead("2027-03-29", new Date("2027-03-27T23:30:00+01:00"))).toBe(2);
  });

  it("lists one day's courses in order", () => {
    expect(lessonsOn([...lessons].reverse(), "2026-12-09").map((l) => l.id)).toEqual(["wed-1", "wed-2"]);
  });

  it("knows which course is on right now", () => {
    expect(isRunning(lessons[0], new Date("2026-12-09T08:30:00+01:00"))).toBe(true);
    expect(isRunning(lessons[0], new Date("2026-12-09T09:30:00+01:00"))).toBe(false);
  });
});

describe("lessonKind", () => {
  it("tells Gruppenübungen from other exercises and lectures", () => {
    expect(lessonKind("Mathematik II - Gruppenübung 3")).toBe("groupExercise");
    expect(lessonKind("Gruppenuebung Mechanik")).toBe("groupExercise");
    expect(lessonKind("GÜ Elektrotechnik")).toBe("groupExercise");
    expect(lessonKind("Tutorium Informatik")).toBe("groupExercise");
    expect(lessonKind("Hörsaalübung Mathematik II")).toBe("exercise");
    expect(lessonKind("Übung Technische Mechanik")).toBe("exercise");
    expect(lessonKind("Mathematik II (Vorlesung)")).toBe("lecture");
    expect(lessonKind("VL Thermodynamik")).toBe("lecture");
    expect(lessonKind("Physik-Praktikum")).toBe("lab");
    expect(lessonKind("Klausur Mathematik II")).toBe("exam");
    expect(lessonKind("Seminar Robotik")).toBe("seminar");
  });

  it("guesses nothing for a plain course name", () => {
    expect(lessonKind("Mathematik II")).toBeNull();
    expect(lessonKind("Güterverkehr")).toBeNull();
    expect(lessonKind("Evaluation")).toBeNull();
  });
});

describe("studIpLink", () => {
  const course = lesson("a", "2026-12-10T10:00:00+01:00", "2026-12-10T12:00:00+01:00");

  it("opens your courses in Stud.IP", () => {
    expect(studIpLink(course)).toBe("https://e-learning.tuhh.de/dispatch.php/my_courses");
  });

  it("opens the course's own Stud.IP page when the calendar names one", () => {
    const link = "https://e-learning.tuhh.de/dispatch.php/course/overview?cid=0123abcd";
    expect(studIpLink({ ...course, link })).toBe(link);
  });

  it("never opens other sites from the calendar", () => {
    expect(studIpLink({ ...course, link: "https://example.com/" })).toBe(
      "https://e-learning.tuhh.de/dispatch.php/my_courses",
    );
  });
});
