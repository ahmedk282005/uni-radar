import { EVENT_SOURCES, eventRows, importWindow } from "./event-sources";

describe("event sources", () => {
  it("only uses sources the database accepts, each once", () => {
    const ids = EVENT_SOURCES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const source of EVENT_SOURCES) {
      expect(source.calendarUrl === "" || source.calendarUrl.startsWith("https://")).toBe(true);
    }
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
