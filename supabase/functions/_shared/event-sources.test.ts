import { type Calendar, EVENT_SOURCES, eventRows, importWindow, mergeCalendars } from "./event-sources";
import type { CalendarEvent } from "./ics";

describe("event sources", () => {
  it("only uses sources the database accepts, each once, with web calendars", () => {
    const ids = EVENT_SOURCES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(["asta", "tuhh"]);
    for (const source of EVENT_SOURCES) {
      const urls = source.calendars.map((c) => c.url);
      expect(new Set(urls).size).toBe(urls.length);
      for (const url of urls) {
        expect(url.startsWith("https://")).toBe(true);
      }
    }
  });

  it("leaves the AStA's and the councils' meetings out, not their events", () => {
    const asta = EVENT_SOURCES.find((s) => s.id === "asta");
    expect(asta?.leaveOut?.test("AStA-Sitzung")).toBe(true);
    expect(asta?.leaveOut?.test("FSR Sitzung")).toBe(true);
    expect(asta?.leaveOut?.test("nerdBar + Karaoke")).toBe(false);
  });

  it("looks a day back and four weeks ahead", () => {
    const window = importWindow(new Date("2026-12-09T12:00:00Z"));
    expect(window.from.toISOString()).toBe("2026-12-08T12:00:00.000Z");
    expect(window.to.toISOString()).toBe("2027-01-06T12:00:00.000Z");
  });

  it("turns events into rows, once per id", () => {
    const event = {
      uid: "a",
      title: "Party",
      description: null,
      location: "LuK",
      url: null,
      startsAt: new Date("2026-12-10T19:00:00Z"),
      endsAt: new Date("2026-12-10T23:00:00Z"),
      allDay: false,
    };
    expect(eventRows([event, { ...event, title: "Copy" }])).toEqual([
      {
        source_uid: "a",
        title: "Party",
        description: null,
        location: "LuK",
        url: null,
        starts_at: "2026-12-10T19:00:00.000Z",
        ends_at: "2026-12-10T23:00:00.000Z",
        all_day: false,
      },
    ]);
  });
});

describe("mergeCalendars", () => {
  const collection: Calendar = { name: "All", url: "https://example.org/all.ics", collects: true };
  const council: Calendar = { name: "Council", url: "https://example.org/council.ics" };
  const cinema: Calendar = { name: "Cinema", url: "https://example.org/cinema.ics" };

  function event(uid: string, title: string, start: string): CalendarEvent {
    const startsAt = new Date(start);
    return {
      uid,
      title,
      description: null,
      location: null,
      url: null,
      startsAt,
      endsAt: new Date(startsAt.getTime() + 2 * 60 * 60 * 1000),
      allDay: false,
    };
  }

  it("shows an event a collection shares with a group's calendar once, with the longer title", () => {
    const merged = mergeCalendars([
      {
        calendar: collection,
        events: [
          event("all-1", "nerdBar", "2026-12-08T17:00:00Z"),
          event("all-2", "Barsu(pilami) (Asta-Café, Gebäude A)", "2026-12-17T18:00:00Z"),
          event("all-3", "nerdBar mit Karaoke", "2026-12-22T17:00:00Z"),
          event("all-4", "BauBar", "2026-12-14T17:00:00Z"),
        ],
      },
      {
        calendar: council,
        events: [
          event("c-1", "nerdBar + Karaoke", "2026-12-08T17:00:00Z"),
          event("c-2", "barsu(pilami) (asta-café, gebäude a)", "2026-12-17T18:00:00Z"),
          event("c-3", "nerdBar", "2026-12-22T17:00:00Z"),
        ],
      },
    ]);
    expect(merged.map((e) => `${e.uid} ${e.title}`)).toEqual([
      "c-1 nerdBar + Karaoke",
      "all-4 BauBar",
      "c-2 barsu(pilami) (asta-café, gebäude a)",
      "all-3 nerdBar mit Karaoke",
    ]);
  });

  it("keeps same-titled events of two groups, and the same title at another time", () => {
    const merged = mergeCalendars([
      { calendar: council, events: [event("a", "Kicker", "2026-12-11T16:00:00Z")] },
      { calendar: cinema, events: [event("b", "Kicker", "2026-12-11T16:00:00Z")] },
      { calendar: collection, events: [event("c", "Kicker", "2026-12-12T16:00:00Z"), event("d", "Bar", "2026-12-11T16:00:00Z")] },
    ]);
    expect(merged.map((e) => e.uid)).toEqual(["a", "b", "d", "c"]);
  });

  it("leaves out titles that match, from every calendar", () => {
    const merged = mergeCalendars(
      [
        { calendar: council, events: [event("a", "FSR Sitzung", "2026-12-09T13:00:00Z"), event("b", "Film", "2026-12-09T18:00:00Z")] },
        { calendar: collection, events: [event("c", "AStA-Sitzung", "2026-12-09T13:15:00Z")] },
      ],
      /sitzung/i,
    );
    expect(merged.map((e) => e.uid)).toEqual(["b"]);
  });

  it("stops at the most events a source may have", () => {
    const events = Array.from({ length: 5 }, (_, i) => event(`e${i}`, `Event ${i}`, `2026-12-1${i}T10:00:00Z`));
    expect(mergeCalendars([{ calendar: council, events }], undefined, 3).map((e) => e.uid)).toEqual(["e0", "e1", "e2"]);
  });
});
