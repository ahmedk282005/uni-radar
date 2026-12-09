import { localDayKey, shouldNoteOpen } from "./app-open";

describe("localDayKey", () => {
  it("pads month and day", () => {
    expect(localDayKey(new Date(2026, 0, 5, 9, 30))).toBe("2026-01-05");
  });

  it("uses the phone's own day, also just before midnight", () => {
    expect(localDayKey(new Date(2026, 11, 9, 23, 59))).toBe("2026-12-09");
    expect(localDayKey(new Date(2026, 11, 10, 0, 1))).toBe("2026-12-10");
  });
});

describe("shouldNoteOpen", () => {
  const morning = new Date(2026, 11, 9, 8, 0);
  const evening = new Date(2026, 11, 9, 22, 0);
  const nextDay = new Date(2026, 11, 10, 8, 0);

  it("notes the first open", () => {
    expect(shouldNoteOpen(null, "a", morning)).toBe(true);
  });

  it("doesn't ask again the same day", () => {
    expect(shouldNoteOpen({ userId: "a", day: localDayKey(morning) }, "a", evening)).toBe(false);
  });

  it("asks again the next day", () => {
    expect(shouldNoteOpen({ userId: "a", day: localDayKey(evening) }, "a", nextDay)).toBe(true);
  });

  it("asks for another account signed in on the same phone", () => {
    expect(shouldNoteOpen({ userId: "a", day: localDayKey(morning) }, "b", evening)).toBe(true);
  });
});
