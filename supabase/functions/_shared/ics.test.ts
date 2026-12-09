import { germanOffsetMs, parseCalendar } from "./ics";

// A calendar around some VEVENT lines, with Windows line breaks like most servers send.
function calendar(...events: string[][]): string {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Test//EN"];
  for (const event of events) {
    lines.push("BEGIN:VEVENT", ...event, "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

// Wide enough for every test that isn't about the window itself.
const ALL = { from: new Date("2020-01-01T00:00:00Z"), to: new Date("2030-01-01T00:00:00Z") };

function iso(date: Date): string {
  return date.toISOString();
}

describe("parseCalendar: times", () => {
  it("reads a German time with its zone, in winter and in summer", () => {
    const [winter, summer] = parseCalendar(
      calendar(
        ["UID:w", "SUMMARY:Winter", "DTSTART;TZID=Europe/Berlin:20261210T180000", "DTEND;TZID=Europe/Berlin:20261210T200000"],
        ["UID:s", "SUMMARY:Summer", "DTSTART;TZID=Europe/Berlin:20270701T180000", "DTEND;TZID=Europe/Berlin:20270701T200000"],
      ),
      ALL,
    );
    expect(iso(winter.startsAt)).toBe("2026-12-10T17:00:00.000Z");
    expect(iso(winter.endsAt)).toBe("2026-12-10T19:00:00.000Z");
    expect(iso(summer.startsAt)).toBe("2027-07-01T16:00:00.000Z");
    expect(winter.allDay).toBe(false);
  });

  it("reads UTC times, and times without a zone as German time", () => {
    const [utc, floating] = parseCalendar(
      calendar(
        ["UID:u", "SUMMARY:UTC", "DTSTART:20261210T170000Z", "DTEND:20261210T180000Z"],
        ["UID:f", "SUMMARY:Floating", "DTSTART:20261211T180000", "DTEND:20261211T190000"],
      ),
      ALL,
    );
    expect(iso(utc.startsAt)).toBe("2026-12-10T17:00:00.000Z");
    expect(iso(floating.startsAt)).toBe("2026-12-11T17:00:00.000Z");
  });

  it("takes a zone it doesn't know (Outlook's names) as German time", () => {
    const [event] = parseCalendar(
      calendar(["UID:o", "SUMMARY:Outlook", 'DTSTART;TZID="W. Europe Standard Time":20261210T180000']),
      ALL,
    );
    expect(iso(event.startsAt)).toBe("2026-12-10T17:00:00.000Z");
  });

  it("reads all-day events as whole German days", () => {
    const [one, two] = parseCalendar(
      calendar(
        ["UID:a", "SUMMARY:One day", "DTSTART;VALUE=DATE:20261210"],
        ["UID:b", "SUMMARY:Two days", "DTSTART;VALUE=DATE:20261211", "DTEND;VALUE=DATE:20261213"],
      ),
      ALL,
    );
    expect(one.allDay).toBe(true);
    expect(iso(one.startsAt)).toBe("2026-12-09T23:00:00.000Z");
    expect(iso(one.endsAt)).toBe("2026-12-10T23:00:00.000Z");
    expect(iso(two.endsAt)).toBe("2026-12-12T23:00:00.000Z");
  });

  it("uses DURATION when there's no end, and two hours when there's neither", () => {
    const [withDuration, without] = parseCalendar(
      calendar(
        ["UID:d", "SUMMARY:Talk", "DTSTART:20261210T170000Z", "DURATION:PT1H30M"],
        ["UID:n", "SUMMARY:Party", "DTSTART:20261211T200000Z"],
      ),
      ALL,
    );
    expect(iso(withDuration.endsAt)).toBe("2026-12-10T18:30:00.000Z");
    expect(iso(without.endsAt)).toBe("2026-12-11T22:00:00.000Z");
  });
});

describe("parseCalendar: text", () => {
  it("joins folded lines and reads escaped characters", () => {
    const text = [
      "BEGIN:VCALENDAR",
      "BEGIN:VEVENT",
      "UID:fold",
      "SUMMARY:Glühwein\\, Waffeln and",
      "  music",
      "DESCRIPTION:Line one\\nLine two\\; with a backslash \\\\",
      "LOCATION:Building A\\, ground floor",
      "DTSTART:20261210T170000Z",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\n");
    const [event] = parseCalendar(text, ALL);
    expect(event.title).toBe("Glühwein, Waffeln and music");
    expect(event.description).toBe("Line one\nLine two; with a backslash \\");
    expect(event.location).toBe("Building A, ground floor");
  });

  it("turns HTML descriptions into text and finds a link in them", () => {
    const [event] = parseCalendar(
      calendar([
        "UID:html",
        "SUMMARY:Quiz",
        "DTSTART:20261210T170000Z",
        "DESCRIPTION:<p>Teams of 4 &amp; more</p><p>Sign up: https://example.org/quiz.</p>",
      ]),
      ALL,
    );
    expect(event.description).toBe("Teams of 4 & more\nSign up: https://example.org/quiz.");
    expect(event.url).toBe("https://example.org/quiz");
  });

  it("removes nested tags completely and decodes entities only once", () => {
    const [event] = parseCalendar(
      calendar([
        "UID:nested",
        "SUMMARY:Quiz",
        "DTSTART:20261210T170000Z",
        "DESCRIPTION:<p>Bring <scr<b>ipt>snacks</p><p>a &amp;lt; b</p>",
      ]),
      ALL,
    );
    expect(event.description).toBe("Bring snacks\na &lt; b");
  });

  it("prefers the URL property and ignores links that aren't web links", () => {
    const [good, bad] = parseCalendar(
      calendar(
        ["UID:1", "SUMMARY:A", "DTSTART:20261210T170000Z", "URL:https://asta.example/a", "DESCRIPTION:see https://other.example"],
        ["UID:2", "SUMMARY:B", "DTSTART:20261210T180000Z", "URL:javascript:alert(1)"],
      ),
      ALL,
    );
    expect(good.url).toBe("https://asta.example/a");
    expect(bad.url).toBeNull();
  });

  it("reads parameters with quotes and colons", () => {
    const [event] = parseCalendar(
      calendar([
        "UID:q",
        "SUMMARY:Quoted",
        'DTSTART;TZID="Europe/Berlin":20261210T180000',
        'LOCATION;ALTREP="https://map.example/a:b":Audimax 1',
      ]),
      ALL,
    );
    expect(iso(event.startsAt)).toBe("2026-12-10T17:00:00.000Z");
    expect(event.location).toBe("Audimax 1");
  });

  it("ignores what's inside a reminder (VALARM)", () => {
    const [event] = parseCalendar(
      calendar([
        "UID:alarm",
        "SUMMARY:Lecture",
        "DESCRIPTION:The real text",
        "DTSTART:20261210T170000Z",
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        "DESCRIPTION:Reminder text",
        "TRIGGER:-PT15M",
        "END:VALARM",
      ]),
      ALL,
    );
    expect(event.description).toBe("The real text");
  });

  it("cuts titles that are too long for the database", () => {
    const [event] = parseCalendar(calendar(["UID:long", `SUMMARY:${"x".repeat(300)}`, "DTSTART:20261210T170000Z"]), ALL);
    expect(event.title).toHaveLength(200);
    expect(event.title.endsWith("…")).toBe(true);
  });
});

describe("parseCalendar: which events", () => {
  it("skips cancelled, private and untitled events", () => {
    const events = parseCalendar(
      calendar(
        ["UID:ok", "SUMMARY:Open", "DTSTART:20261210T170000Z"],
        ["UID:c", "SUMMARY:Cancelled", "STATUS:CANCELLED", "DTSTART:20261210T170000Z"],
        ["UID:p", "SUMMARY:Board meeting", "CLASS:PRIVATE", "DTSTART:20261210T170000Z"],
        ["UID:t", "DTSTART:20261210T170000Z"],
        ["UID:x", "SUMMARY:No start"],
      ),
      ALL,
    );
    expect(events.map((e) => e.uid)).toEqual(["ok"]);
  });

  it("keeps only events that overlap the window, sorted, at most `max`", () => {
    const text = calendar(
      ["UID:late", "SUMMARY:Late", "DTSTART:20261212T170000Z"],
      ["UID:early", "SUMMARY:Early", "DTSTART:20261210T170000Z"],
      ["UID:past", "SUMMARY:Past", "DTSTART:20261101T170000Z"],
      ["UID:running", "SUMMARY:Still running", "DTSTART:20261209T080000Z", "DTEND:20261210T080000Z"],
      ["UID:far", "SUMMARY:Far", "DTSTART:20270301T170000Z"],
    );
    const window = { from: new Date("2026-12-09T12:00:00Z"), to: new Date("2027-01-06T12:00:00Z") };
    expect(parseCalendar(text, window).map((e) => e.uid)).toEqual(["running", "early", "late"]);
    expect(parseCalendar(text, window, 2).map((e) => e.uid)).toEqual(["running", "early"]);
  });
});

describe("parseCalendar: repeating events", () => {
  it("repeats weekly on the given days, leaves out EXDATEs and stops after COUNT", () => {
    const events = parseCalendar(
      calendar([
        "UID:sport",
        "SUMMARY:Football",
        "DTSTART;TZID=Europe/Berlin:20261208T180000",
        "DTEND;TZID=Europe/Berlin:20261208T200000",
        "RRULE:FREQ=WEEKLY;BYDAY=TU,TH;COUNT=5",
        "EXDATE;TZID=Europe/Berlin:20261210T180000",
      ]),
      ALL,
    );
    expect(events.map((e) => iso(e.startsAt))).toEqual([
      "2026-12-08T17:00:00.000Z",
      "2026-12-15T17:00:00.000Z",
      "2026-12-17T17:00:00.000Z",
      "2026-12-22T17:00:00.000Z",
    ]);
    expect(events[0].uid).toBe("sport@20261208T170000Z");
    expect(iso(events[1].endsAt)).toBe("2026-12-15T19:00:00.000Z");
  });

  it("keeps the German time across the change to winter time", () => {
    const events = parseCalendar(
      calendar([
        "UID:dst",
        "SUMMARY:Choir",
        "DTSTART;TZID=Europe/Berlin:20261020T180000",
        "RRULE:FREQ=WEEKLY;UNTIL=20261027T235959Z",
      ]),
      ALL,
    );
    expect(events.map((e) => iso(e.startsAt))).toEqual(["2026-10-20T16:00:00.000Z", "2026-10-27T17:00:00.000Z"]);
  });

  it("repeats monthly on the first Monday or the last Friday", () => {
    const firstMonday = parseCalendar(
      calendar(["UID:m", "SUMMARY:Plenum", "DTSTART:20270104T170000Z", "RRULE:FREQ=MONTHLY;BYDAY=1MO;COUNT=2"]),
      ALL,
    );
    expect(firstMonday.map((e) => iso(e.startsAt))).toEqual(["2027-01-04T17:00:00.000Z", "2027-02-01T17:00:00.000Z"]);
    const lastFriday = parseCalendar(
      calendar(["UID:f", "SUMMARY:Party", "DTSTART:20270129T200000Z", "RRULE:FREQ=MONTHLY;BYDAY=-1FR;COUNT=2"]),
      ALL,
    );
    expect(lastFriday.map((e) => iso(e.startsAt))).toEqual(["2027-01-29T20:00:00.000Z", "2027-02-26T20:00:00.000Z"]);
  });

  it("moves one changed date (RECURRENCE-ID) and keeps its id", () => {
    const events = parseCalendar(
      calendar(
        ["UID:talk", "SUMMARY:Talk", "DTSTART:20261208T170000Z", "RRULE:FREQ=WEEKLY;COUNT=3"],
        ["UID:talk", "SUMMARY:Talk (moved)", "RECURRENCE-ID:20261215T170000Z", "DTSTART:20261216T170000Z"],
      ),
      ALL,
    );
    expect(events.map((e) => `${e.uid} ${iso(e.startsAt)} ${e.title}`)).toEqual([
      "talk@20261208T170000Z 2026-12-08T17:00:00.000Z Talk",
      "talk@20261215T170000Z 2026-12-16T17:00:00.000Z Talk (moved)",
      "talk@20261222T170000Z 2026-12-22T17:00:00.000Z Talk",
    ]);
  });

  it("finds this week's date of a weekly event that began years ago", () => {
    const events = parseCalendar(
      calendar(["UID:old", "SUMMARY:Board games", "DTSTART;TZID=Europe/Berlin:20241203T190000", "RRULE:FREQ=WEEKLY"]),
      { from: new Date("2026-12-07T00:00:00Z"), to: new Date("2026-12-14T00:00:00Z") },
    );
    expect(events.map((e) => iso(e.startsAt))).toEqual(["2026-12-08T18:00:00.000Z"]);
  });

  it("gives only the first date for a rule it doesn't understand", () => {
    const events = parseCalendar(
      calendar(["UID:odd", "SUMMARY:Odd", "DTSTART:20261208T170000Z", "RRULE:FREQ=MONTHLY;BYDAY=MO,TU;BYSETPOS=-1"]),
      ALL,
    );
    expect(events.map((e) => e.uid)).toEqual(["odd"]);
  });
});

// Shaped like TUHH's public calendar (intranet.tuhh.de/events/tuhh.ics) in December 2026, with
// its quirks: fractional COUNTs, entities in plain text, "STATUS:CONF IRMED". Texts made up.
const TUHH = [
  "BEGIN:VCALENDAR",
  "VERSION:2.0",
  "PRODID:-//TUHH//TUHH Event Calendar//EN",
  "BEGIN:VTIMEZONE",
  "TZID:Europe/Berlin",
  "BEGIN:DAYLIGHT",
  "TZOFFSETFROM:+0100",
  "TZOFFSETTO:+0200",
  "DTSTART:19700329T020000",
  "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
  "END:DAYLIGHT",
  "BEGIN:STANDARD",
  "TZOFFSETFROM:+0200",
  "TZOFFSETTO:+0100",
  "DTSTART:19701025T030000",
  "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
  "END:STANDARD",
  "END:VTIMEZONE",
  "BEGIN:VEVENT",
  "DTSTAMP:20261209T124011Z",
  "DTSTART:20261011",
  "RRULE:FREQ=DAILY;COUNT=82.041666666667",
  "SUMMARY:Ausstellung im Foyer",
  "CLASS:PUBLIC",
  "DESCRIPTION:Bilder &amp; Geschichten aus Harburg &ndash; jeden Tag &hellip;",
  "LOCATION:TUHH, Gebäude H",
  "URL;VALUE=URI:https://intranet.tuhh.de/events/einzeln.php?id=1",
  "UID:20261011T0000001@intranet.tuhh.de",
  "STATUS:CONF IRMED",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTSTAMP:20261209T124011Z",
  "DTSTART;TZID=Europe/Berlin:20261210T100000",
  "DTEND;TZID=Europe/Berlin:20261210T140000",
  "SUMMARY:Workshop: Bewerbung",
  "CLASS:PUBLIC",
  "DESCRIPTION:Was sind deine Stärken? &hellip;",
  "LOCATION:TUHH, Gebäude A, Raum A0.09",
  "URL;VALUE=URI:https://intranet.tuhh.de/events/einzeln.php?id=2",
  "UID:20261210T1000002@intranet.tuhh.de",
  "STATUS:CONF IRMED",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTSTAMP:20261209T124011Z",
  "DTSTART:20261211",
  "RRULE:FREQ=DAILY;COUNT=2",
  "SUMMARY:Kick-off Mentoring",
  "CLASS:PUBLIC",
  "UID:20261211T0000003@intranet.tuhh.de",
  "STATUS:CONF IRMED",
  "END:VEVENT",
  "END:VCALENDAR",
].join("\r\n");

describe("parseCalendar: TUHH's calendar", () => {
  const window = { from: new Date("2026-12-08T23:00:00Z"), to: new Date("2027-01-06T23:00:00Z") };

  it("reads an all-day event repeated every day as one event over all its days", () => {
    const [exhibition] = parseCalendar(TUHH, window);
    expect(exhibition.uid).toBe("20261011T0000001@intranet.tuhh.de");
    expect(exhibition.allDay).toBe(true);
    // 82 days from 11 Oct: the last one is 31 Dec, so it ends at midnight into 1 Jan (German time).
    expect(iso(exhibition.startsAt)).toBe("2026-10-10T22:00:00.000Z");
    expect(iso(exhibition.endsAt)).toBe("2026-12-31T23:00:00.000Z");
    expect(exhibition.url).toBe("https://intranet.tuhh.de/events/einzeln.php?id=1");
  });

  it("decodes entities in plain-text descriptions and keeps 'CONF IRMED' events", () => {
    const events = parseCalendar(TUHH, window);
    expect(events.map((e) => e.title)).toEqual(["Ausstellung im Foyer", "Workshop: Bewerbung", "Kick-off Mentoring"]);
    expect(events[0].description).toBe("Bilder & Geschichten aus Harburg \u2013 jeden Tag \u2026");
    expect(events[1].description).toBe("Was sind deine St\u00e4rken? \u2026");
    expect(iso(events[1].startsAt)).toBe("2026-12-10T09:00:00.000Z");
    expect(iso(events[2].endsAt)).toBe("2026-12-12T23:00:00.000Z");
  });

  it("rounds a fractional COUNT on other repeats too", () => {
    const events = parseCalendar(
      calendar(["UID:r", "SUMMARY:Talk", "DTSTART:20261208T170000Z", "RRULE:FREQ=WEEKLY;COUNT=2.958"]),
      ALL,
    );
    expect(events).toHaveLength(3);
  });

  it("still repeats an all-day event day by day when days are left out", () => {
    const events = parseCalendar(
      calendar(["UID:d", "SUMMARY:Fair", "DTSTART:20261208", "RRULE:FREQ=DAILY;COUNT=3", "EXDATE;VALUE=DATE:20261209"]),
      ALL,
    );
    expect(events.map((e) => e.uid)).toEqual(["d@20261207T230000Z", "d@20261209T230000Z"]);
  });

  it("decodes numeric entities but leaves unknown and control ones alone", () => {
    const [event] = parseCalendar(
      calendar(["UID:n", "SUMMARY:Caf&#233; &#x2013; &foo; &#7;", "DTSTART:20261208T170000Z"]),
      ALL,
    );
    expect(event.title).toBe("Caf\u00e9 \u2013 &foo; &#7;");
  });
});

describe("germanOffsetMs", () => {
  // What Node's full Intl says German time is at that instant, as an offset from UTC.
  function intlOffsetMs(utcMs: number): number {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Europe/Berlin",
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).formatToParts(new Date(utcMs));
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
    return Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute")) - utcMs;
  }

  it("matches the time zone database every hour around each switch, 2024 to 2035", () => {
    for (let year = 2024; year <= 2035; year++) {
      for (const month of [3, 10]) {
        const start = Date.UTC(year, month - 1, 24);
        for (let ms = start; ms < start + 9 * 24 * 3600 * 1000; ms += 3600 * 1000) {
          expect([new Date(ms).toISOString(), germanOffsetMs(ms)]).toEqual([new Date(ms).toISOString(), intlOffsetMs(ms)]);
        }
      }
    }
  });

  it("is UTC+1 in winter and UTC+2 in summer", () => {
    expect(germanOffsetMs(Date.UTC(2026, 11, 10, 12))).toBe(3600 * 1000);
    expect(germanOffsetMs(Date.UTC(2027, 6, 1, 12))).toBe(2 * 3600 * 1000);
    // 2027's switches: 28 March and 31 October, at 01:00 UTC.
    expect(germanOffsetMs(Date.UTC(2027, 2, 28, 0, 59))).toBe(3600 * 1000);
    expect(germanOffsetMs(Date.UTC(2027, 2, 28, 1, 0))).toBe(2 * 3600 * 1000);
    expect(germanOffsetMs(Date.UTC(2027, 9, 31, 0, 59))).toBe(2 * 3600 * 1000);
    expect(germanOffsetMs(Date.UTC(2027, 9, 31, 1, 0))).toBe(3600 * 1000);
  });

  it("reads German times without Intl (the phone's engine has only basic support)", () => {
    const real = Intl.DateTimeFormat;
    // Any use of Intl would now throw.
    (Intl as { DateTimeFormat: unknown }).DateTimeFormat = function broken() {
      throw new Error("no Intl here");
    };
    try {
      const [summer] = parseCalendar(
        calendar(["UID:s", "SUMMARY:Summer", "DTSTART;TZID=Europe/Berlin:20270701T180000", "DTEND:20270701T200000"]),
        ALL,
      );
      expect(iso(summer.startsAt)).toBe("2027-07-01T16:00:00.000Z");
      expect(iso(summer.endsAt)).toBe("2027-07-01T18:00:00.000Z");
    } finally {
      (Intl as { DateTimeFormat: unknown }).DateTimeFormat = real;
    }
  });
});
