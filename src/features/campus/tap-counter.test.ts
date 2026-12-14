import {
  addSeen,
  formatCount,
  goalAt,
  goalPassed,
  NO_TOTAL,
  parseTapTotal,
  shownTotal,
  tapGoal,
  withServerTotal,
  berlinDay,
} from "./tap-counter";

describe("parseTapTotal", () => {
  it("reads numbers and bigint strings", () => {
    expect(parseTapTotal(12)).toBe(12);
    expect(parseTapTotal("12345")).toBe(12345);
    expect(parseTapTotal(0)).toBe(0);
  });

  it("refuses anything else", () => {
    expect(parseTapTotal(null)).toBeNull();
    expect(parseTapTotal(-1)).toBeNull();
    expect(parseTapTotal(1.5)).toBeNull();
    expect(parseTapTotal("lots")).toBeNull();
    expect(parseTapTotal({ total: 3 })).toBeNull();
  });
});

describe("the shown total", () => {
  it("is unknown until the server answered", () => {
    expect(shownTotal(addSeen(NO_TOTAL, 3))).toBeNull();
  });

  it("climbs with every tap seen after the server's answer", () => {
    let total = withServerTotal(NO_TOTAL, 100);
    total = addSeen(total, 1);
    total = addSeen(total, 5);
    expect(shownTotal(total)).toBe(106);
  });

  it("takes the server's next answer as the truth", () => {
    const total = withServerTotal(addSeen(withServerTotal(NO_TOTAL, 100), 3), 110);
    expect(shownTotal(total)).toBe(110);
    expect(total.seen).toBe(0);
  });

  it("never jumps back when the server hasn't counted the latest taps yet", () => {
    const total = withServerTotal(addSeen(withServerTotal(NO_TOTAL, 100), 4), 102);
    expect(shownTotal(total)).toBe(104);
  });
});

describe("formatCount", () => {
  it("groups thousands the way each language writes them", () => {
    expect(formatCount(7, "en")).toBe("7");
    expect(formatCount(999, "de")).toBe("999");
    expect(formatCount(12345, "en")).toBe("12,345");
    expect(formatCount(12345, "de")).toBe("12.345");
    expect(formatCount(1234567, "en")).toBe("1,234,567");
  });
});

describe("goals", () => {
  it("get bigger: 100, 250, 500, 1,000, 2,500, …", () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map(goalAt)).toEqual([100, 250, 500, 1000, 2500, 5000, 10000, 25000]);
  });

  it("show how far it is to the next one", () => {
    expect(tapGoal(0)).toEqual({ previous: 0, next: 100, progress: 0 });
    expect(tapGoal(50)).toEqual({ previous: 0, next: 100, progress: 0.5 });
    expect(tapGoal(100)).toEqual({ previous: 100, next: 250, progress: 0 });
    expect(tapGoal(12345)).toEqual({ previous: 10000, next: 25000, progress: 2345 / 15000 });
  });

  it("notice when a tap passes one", () => {
    expect(goalPassed(9998, 10003)).toBe(10000);
    expect(goalPassed(9998, 9999)).toBeNull();
    expect(goalPassed(10000, 10001)).toBeNull();
    expect(goalPassed(99, 600)).toBe(500);
    expect(goalPassed(500, 400)).toBeNull();
  });
});

describe("berlinDay", () => {
  it("flips at midnight Berlin time in winter (UTC+1)", () => {
    expect(berlinDay(new Date("2026-12-14T22:59:59Z"))).toBe("2026-12-14");
    expect(berlinDay(new Date("2026-12-14T23:00:00Z"))).toBe("2026-12-15");
  });

  it("flips at midnight Berlin time in summer (UTC+2)", () => {
    expect(berlinDay(new Date("2026-07-14T21:59:59Z"))).toBe("2026-07-14");
    expect(berlinDay(new Date("2026-07-14T22:00:00Z"))).toBe("2026-07-15");
  });

  it("changes offset on the last Sundays of March and October", () => {
    // 2026: summer time starts 29 March, ends 25 October, both at 01:00 UTC.
    expect(berlinDay(new Date("2026-03-28T22:30:00Z"))).toBe("2026-03-28");
    expect(berlinDay(new Date("2026-03-28T23:00:00Z"))).toBe("2026-03-29");
    expect(berlinDay(new Date("2026-10-24T21:59:00Z"))).toBe("2026-10-24");
    expect(berlinDay(new Date("2026-10-24T22:00:00Z"))).toBe("2026-10-25");
    expect(berlinDay(new Date("2026-10-25T22:59:00Z"))).toBe("2026-10-25");
    expect(berlinDay(new Date("2026-10-25T23:00:00Z"))).toBe("2026-10-26");
  });
});
