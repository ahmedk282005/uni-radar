import {
  buildGoing,
  dayLabel,
  friendsGoingToday,
  goingText,
  groupByDay,
  importReadSomething,
  isOnToday,
  matchesFilter,
  NOBODY_GOING,
  parseEvents,
  parseGoingCounts,
  timeText,
  withMyAnswer,
  type CampusEvent,
  type Going,
} from "./events";
import { eventStrings } from "./strings";

const en = eventStrings.en;
// The German table has the same texts; tests call it like the English one.
const de = eventStrings.de as unknown as typeof en;

// Local times (the phone's), so the tests mean the same in any time zone.
const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute);
// Thursday 10 Dec 2026, 12:00
const NOW = at(10, 12);

function event(id: string, startsAt: Date, endsAt: Date, extra: Partial<CampusEvent> = {}): CampusEvent {
  return {
    id,
    source: "asta",
    title: id,
    description: null,
    location: null,
    url: null,
    startsAt,
    endsAt,
    allDay: false,
    ...extra,
  };
}

const going = (me: boolean, names: string[], total: number): Going => ({ me, names, total });

describe("parseEvents", () => {
  const row = {
    id: "a",
    source: "tuhh",
    title: "Quiz",
    description: null,
    location: "Mensa",
    url: "https://example.org/quiz",
    starts_at: "2026-12-10T17:00:00+00:00",
    ends_at: "2026-12-10T19:00:00+00:00",
    all_day: false,
  };

  it("reads rows and sorts them by start", () => {
    const later = { ...row, id: "b", starts_at: "2026-12-11T17:00:00+00:00", ends_at: "2026-12-11T18:00:00+00:00" };
    const events = parseEvents([later, row]);
    expect(events.map((e) => e.id)).toEqual(["a", "b"]);
    expect(events[0].startsAt.toISOString()).toBe("2026-12-10T17:00:00.000Z");
    expect(events[0].location).toBe("Mensa");
    expect(events[0].url).toBe("https://example.org/quiz");
    expect(events[0].source).toBe("tuhh");
  });

  it("leaves out rows it doesn't understand and links that aren't web links", () => {
    expect(parseEvents(null)).toEqual([]);
    expect(parseEvents([{ ...row, starts_at: "soon" }, { ...row, title: 3 }, { ...row, source: null }, "x"])).toEqual([]);
    expect(parseEvents([{ ...row, url: "javascript:alert(1)" }])[0].url).toBeNull();
  });
});

describe("parseGoingCounts", () => {
  it("maps events to numbers and skips odd rows", () => {
    const counts = parseGoingCounts([{ event_id: "a", going: 3 }, { event_id: "b" }, null]);
    expect([...counts]).toEqual([["a", 3]]);
    expect(parseGoingCounts("x").size).toBe(0);
  });
});

describe("buildGoing", () => {
  it("puts you, your people's names and the total together", () => {
    const rows = [
      { eventId: "a", userId: "me", name: "Khamis" },
      { eventId: "a", userId: "u2", name: "Lena" },
      { eventId: "a", userId: "u1", name: "Jonas" },
      { eventId: "b", userId: "u1", name: "Jonas" },
    ];
    const result = buildGoing(rows, new Map([["a", 7], ["c", 2]]), "me");
    expect(result.get("a")).toEqual(going(true, ["Jonas", "Lena"], 7));
    // The count can lag behind the names: never show fewer than the names.
    expect(result.get("b")).toEqual(going(false, ["Jonas"], 1));
    // Only strangers going.
    expect(result.get("c")).toEqual(going(false, [], 2));
  });
});

describe("withMyAnswer", () => {
  it("adds or takes back your answer at once", () => {
    expect(withMyAnswer(going(false, ["Lena"], 3), true)).toEqual(going(true, ["Lena"], 4));
    expect(withMyAnswer(going(true, [], 1), false)).toEqual(going(false, [], 0));
    const same = going(true, [], 1);
    expect(withMyAnswer(same, true)).toBe(same);
  });
});

describe("groupByDay", () => {
  it("groups upcoming events by day and puts ones already running under today", () => {
    const festival = event("festival", at(8, 10), at(12, 22));
    const over = event("over", at(10, 8), at(10, 10));
    const quiz = event("quiz", at(10, 18), at(10, 20));
    const party = event("party", at(11, 22), at(12, 3));
    const days = groupByDay([party, quiz, over, festival], NOW);
    expect(days.map((d) => d.events.map((e) => e.id))).toEqual([["festival", "quiz"], ["party"]]);
    expect(days[0].day).toEqual(at(10, 0));
    expect(days[1].day).toEqual(at(11, 0));
  });
});

describe("dayLabel", () => {
  it("says today, tomorrow or the date", () => {
    expect(dayLabel(at(10, 0), NOW, en)).toBe("Today");
    expect(dayLabel(at(11, 0), NOW, en)).toBe("Tomorrow");
    expect(dayLabel(at(14, 0), NOW, en)).toBe("Monday 14 Dec");
    expect(dayLabel(at(14, 0), NOW, de)).toBe("Montag, 14. Dez.");
    expect(dayLabel(at(11, 0), NOW, de)).toBe("Morgen");
  });
});

describe("timeText", () => {
  it("shows start and end on one day", () => {
    expect(timeText(event("a", at(10, 18), at(10, 20, 30)), NOW, en)).toBe("18:00–20:30");
  });

  it("says when something is on now", () => {
    expect(timeText(event("a", at(10, 11), at(10, 14)), NOW, en)).toBe("Now · until 14:00");
    expect(timeText(event("a", at(9, 11), at(11, 14)), NOW, en)).toBe("Now · until Fri 14:00");
    expect(timeText(event("a", at(10, 11), at(10, 14)), NOW, de)).toBe("Jetzt · bis 14:00");
  });

  it("names the end day when it ends on another day", () => {
    expect(timeText(event("a", at(11, 22), at(12, 3)), NOW, en)).toBe("22:00 until Sat 03:00");
    expect(timeText(event("a", at(11, 22), at(12, 3)), NOW, de)).toBe("22:00 bis Sa 03:00");
  });

  it("handles all-day events, which end at midnight of the next day", () => {
    expect(timeText(event("a", at(11, 0), at(12, 0), { allDay: true }), NOW, en)).toBe("All day");
    expect(timeText(event("a", at(11, 0), at(14, 0), { allDay: true }), NOW, en)).toBe("All day, until Sun 13 Dec");
    expect(timeText(event("a", at(11, 0), at(14, 0), { allDay: true }), NOW, de)).toBe(
      "Ganztägig, bis So, 13. Dez.",
    );
  });
});

describe("isOnToday", () => {
  it("is true for today's events and running ones, not for later or finished ones", () => {
    expect(isOnToday(event("a", at(10, 18), at(10, 20)), NOW)).toBe(true);
    expect(isOnToday(event("a", at(8, 10), at(12, 20)), NOW)).toBe(true);
    expect(isOnToday(event("a", at(11, 18), at(11, 20)), NOW)).toBe(false);
    expect(isOnToday(event("a", at(10, 8), at(10, 10)), NOW)).toBe(false);
  });
});

describe("goingText", () => {
  it("says nothing when nobody is going", () => {
    expect(goingText(NOBODY_GOING, en)).toBeNull();
  });

  it("names you and your people, and counts the rest", () => {
    expect(goingText(going(true, [], 1), en)).toBe("You're going");
    expect(goingText(going(false, ["Lena"], 1), en)).toBe("Lena is going");
    expect(goingText(going(true, ["Lena"], 2), en)).toBe("You and Lena are going");
    expect(goingText(going(false, ["Jonas", "Lena"], 2), en)).toBe("Jonas and Lena are going");
    expect(goingText(going(true, ["Jonas", "Lena"], 3), en)).toBe("You, Jonas and Lena are going");
    expect(goingText(going(true, ["Jonas", "Lena"], 5), en)).toBe("You, Jonas + 3 going");
    expect(goingText(going(false, ["Lena"], 4), en)).toBe("Lena + 3 going");
    expect(goingText(going(false, [], 5), en)).toBe("5 going");
  });

  it("speaks German with du", () => {
    expect(goingText(going(true, [], 1), de)).toBe("Du bist dabei");
    expect(goingText(going(true, ["Lena"], 2), de)).toBe("Du und Lena seid dabei");
    expect(goingText(going(true, ["Jonas", "Lena"], 3), de)).toBe("Du, Jonas und Lena seid dabei");
    expect(goingText(going(false, ["Jonas", "Lena"], 2), de)).toBe("Jonas und Lena sind dabei");
    expect(goingText(going(false, [], 1), de)).toBe("1 ist dabei");
    expect(goingText(going(false, [], 4), de)).toBe("4 sind dabei");
  });
});

describe("friendsGoingToday", () => {
  const quiz = event("quiz", at(10, 18), at(10, 20));
  const lunch = event("lunch", at(10, 13), at(10, 14));
  const tomorrow = event("tomorrow", at(11, 18), at(11, 20));

  it("picks the next event today that your people are going to", () => {
    const result = friendsGoingToday(
      [quiz, lunch, tomorrow],
      new Map([
        ["quiz", going(true, ["Lena"], 9)],
        ["lunch", going(false, ["Jonas", "Lena"], 2)],
        ["tomorrow", going(false, ["Mia"], 1)],
      ]),
      NOW,
      en,
    );
    expect(result?.event.id).toBe("lunch");
    expect(result?.text).toBe("Jonas and Lena are going to lunch");
    expect(result?.label).toBe("Jonas and Lena are going to lunch, 13:00–14:00. Opens the events.");
  });

  it("stays away when only you or only strangers are going", () => {
    const result = friendsGoingToday(
      [quiz, lunch],
      new Map([
        ["quiz", going(true, [], 1)],
        ["lunch", going(false, [], 12)],
      ]),
      NOW,
      en,
    );
    expect(result).toBeNull();
  });

  it("keeps long lists short and speaks German", () => {
    const many = new Map([["quiz", going(false, ["A", "B", "C", "D"], 4)]]);
    expect(friendsGoingToday([quiz], many, NOW, en)?.text).toBe("A, B + 2 are going to quiz");
    const one = new Map([["quiz", going(false, ["Lena"], 1)]]);
    expect(friendsGoingToday([quiz], one, NOW, en)?.text).toBe("Lena is going to quiz");
    expect(friendsGoingToday([quiz], one, NOW, de)?.text).toBe("Lena ist bei quiz dabei");
  });
});

describe("importReadSomething", () => {
  it("is true only when a calendar was read", () => {
    expect(importReadSomething({ sources: { asta: 12 } })).toBe(true);
    expect(importReadSomething({ sources: { asta: 0 } })).toBe(true);
    expect(importReadSomething({ sources: { asta: "recent" } })).toBe(false);
    expect(importReadSomething({ sources: {} })).toBe(false);
    expect(importReadSomething(null)).toBe(false);
  });
});

describe("matchesFilter", () => {
  const start = at(10, 18);
  const end = at(10, 20);
  const asta = event("asta", start, end);
  const newsletter = event("news", start, end, { source: "newsletter" });
  const tuhh = event("tuhh", start, end, { source: "tuhh" });
  const editor = event("editor", start, end, { source: "editor" });
  const ids = (filter: "all" | "asta" | "tuhh") =>
    [asta, newsletter, tuhh, editor].filter((e) => matchesFilter(e, filter)).map((e) => e.id);

  it("shows everything under All, the AStA's (with its newsletter) under AStA, TUHH's under TUHH", () => {
    expect(ids("all")).toEqual(["asta", "news", "tuhh", "editor"]);
    expect(ids("asta")).toEqual(["asta", "news"]);
    expect(ids("tuhh")).toEqual(["tuhh"]);
  });
});
