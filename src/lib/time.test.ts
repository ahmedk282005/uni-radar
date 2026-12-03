import { formatDayTime, formatTime } from "./time";

describe("formatTime", () => {
  it("pads hours and minutes", () => {
    expect(formatTime(new Date(2026, 11, 3, 9, 5))).toBe("09:05");
  });
});

describe("formatDayTime", () => {
  const now = new Date(2026, 11, 3, 18, 0);
  it("shows only the time for today", () => {
    expect(formatDayTime(new Date(2026, 11, 3, 17, 42), now)).toBe("17:42");
  });
  it("adds the date for earlier days", () => {
    expect(formatDayTime(new Date(2026, 10, 18, 17, 42), now)).toBe("18.11. 17:42");
  });
});
