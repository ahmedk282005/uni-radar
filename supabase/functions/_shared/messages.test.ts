import {
  arrivalExpiry,
  arrivalMessage,
  clockTime,
  friendRequestExpiry,
  friendRequestMessage,
  isPingKind,
  pingExpiry,
  pingMessage,
  planExpiry,
  planMessage,
} from "./messages";

// 11:00 UTC on a December day is 12:00 in Hamburg (winter time).
const NOON = new Date("2026-12-07T11:00:00Z");

describe("clockTime", () => {
  it("shows German time, winter and summer", () => {
    expect(clockTime(new Date("2026-12-07T08:05:00Z"))).toBe("09:05");
    expect(clockTime(new Date("2026-07-07T08:05:00Z"))).toBe("10:05");
  });

  it("uses the 24-hour clock", () => {
    expect(clockTime(new Date("2026-12-07T16:42:00Z"))).toBe("17:42");
    expect(clockTime(new Date("2026-12-06T23:15:00Z"))).toBe("00:15");
  });
});

describe("planMessage", () => {
  const plan = { posterName: "Jonas", groupName: "Lerngruppe", title: "Mensa" };

  it("names who asked, the plan, its time and the group", () => {
    expect(planMessage({ ...plan, startsAt: new Date("2026-12-07T11:30:00Z"), now: NOON })).toEqual({
      title: "Jonas asked: Mensa at 12:30",
      body: "Lerngruppe · Are you in?",
    });
  });

  it("says now for a plan that starts now or a moment ago", () => {
    expect(planMessage({ ...plan, startsAt: NOON, now: NOON }).title).toBe("Jonas asked: Mensa now");
    const late = new Date(NOON.getTime() + 60 * 1000);
    expect(planMessage({ ...plan, startsAt: NOON, now: late }).title).toBe("Jonas asked: Mensa now");
  });

  it("gives the time from two minutes ahead", () => {
    const soon = new Date(NOON.getTime() + 2 * 60 * 1000);
    expect(planMessage({ ...plan, startsAt: soon, now: NOON }).title).toBe("Jonas asked: Mensa at 12:02");
  });
});

describe("planExpiry", () => {
  it("is an hour after the plan's time", () => {
    expect(planExpiry(NOON).toISOString()).toBe("2026-12-07T12:00:00.000Z");
  });
});

describe("arrivalMessage", () => {
  it("says who arrived and why you're told, never where", () => {
    expect(arrivalMessage("Lena")).toEqual({
      title: "Lena is at uni",
      body: "You asked to hear when Lena arrives.",
    });
  });

  it("expires after half an hour", () => {
    expect(arrivalExpiry(NOON).toISOString()).toBe("2026-12-07T11:30:00.000Z");
  });
});

describe("pingMessage", () => {
  it("words each kind with who sent it", () => {
    expect(pingMessage("coffee", "Jonas")).toEqual({ title: "☕ Jonas: Coffee?", body: "Jonas saw you're at uni." });
    expect(pingMessage("wave", "Jonas").title).toBe("👋 Jonas waves at you");
    expect(pingMessage("mensa", "Jonas").title).toBe("🍽️ Jonas: Mensa?");
    expect(pingMessage("study", "Jonas").title).toBe("📚 Jonas: Study together?");
  });

  it("only accepts the fixed kinds", () => {
    expect(isPingKind("coffee")).toBe(true);
    expect(isPingKind("hello there")).toBe(false);
    expect(isPingKind(undefined)).toBe(false);
  });

  it("expires after half an hour", () => {
    expect(pingExpiry(NOON).toISOString()).toBe("2026-12-07T11:30:00.000Z");
  });
});

describe("friendRequestMessage", () => {
  it("says who asked and that nothing is shared yet", () => {
    expect(friendRequestMessage("Jonas")).toEqual({
      title: "Jonas wants to be friends on Campus Radar",
      body: "Nothing is shared until you say yes.",
    });
  });

  it("lasts as long as the request: 14 days", () => {
    expect(friendRequestExpiry(NOON).toISOString()).toBe("2026-12-21T11:00:00.000Z");
  });
});
