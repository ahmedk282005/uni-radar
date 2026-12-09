import {
  arrivalExpiry,
  arrivalMessage,
  clockTime,
  friendRequestExpiry,
  friendRequestMessage,
  isPingKind,
  messageLanguage,
  pingExpiry,
  pingMessage,
  planExpiry,
  planMessage,
  testMessage,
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

describe("German notifications (#155)", () => {
  it("only German is German; anything else is English", () => {
    expect(messageLanguage("de")).toBe("de");
    expect(messageLanguage("en")).toBe("en");
    expect(messageLanguage("fr")).toBe("en");
    expect(messageLanguage(null)).toBe("en");
    expect(messageLanguage(undefined)).toBe("en");
  });

  it("words a plan in German, with the same German time", () => {
    const plan = { posterName: "Jonas", groupName: "Lerngruppe", title: "Mensa", language: "de" as const };
    expect(planMessage({ ...plan, startsAt: new Date("2026-12-07T11:30:00Z"), now: NOON })).toEqual({
      title: "Jonas fragt: Mensa um 12:30",
      body: "Lerngruppe · Bist du dabei?",
    });
    expect(planMessage({ ...plan, startsAt: NOON, now: NOON }).title).toBe("Jonas fragt: Mensa jetzt");
  });

  it("words an arrival in German, still never saying where", () => {
    expect(arrivalMessage("Lena", "de")).toEqual({
      title: "Lena ist an der Uni",
      body: "Du wolltest wissen, wann Lena ankommt.",
    });
  });

  it("words every kind of ping in German", () => {
    expect(pingMessage("coffee", "Jonas", "de")).toEqual({
      title: "☕ Jonas: Kaffee?",
      body: "Jonas hat gesehen, dass du an der Uni bist.",
    });
    expect(pingMessage("wave", "Jonas", "de").title).toBe("👋 Jonas winkt dir zu");
    expect(pingMessage("mensa", "Jonas", "de").title).toBe("🍽️ Jonas: Mensa?");
    expect(pingMessage("study", "Jonas", "de").title).toBe("📚 Jonas: Zusammen lernen?");
  });

  it("words a friend request in German, with the same reassurance", () => {
    expect(friendRequestMessage("Jonas", "de")).toEqual({
      title: "Jonas möchte auf Campus Radar mit dir befreundet sein",
      body: "Es wird nichts geteilt, bis du Ja sagst.",
    });
  });

  it("words the test in both languages", () => {
    expect(testMessage("de").body).toBe("Mitteilungen funktionieren. Hier hörst du von deinen Freunden.");
    expect(testMessage().body).toBe("Notifications work. You'll hear from your friends here.");
  });

  it("keeps English as the default everywhere", () => {
    expect(arrivalMessage("Lena").title).toBe("Lena is at uni");
    expect(pingMessage("wave", "Jonas").title).toBe("👋 Jonas waves at you");
    expect(friendRequestMessage("Jonas").title).toBe("Jonas wants to be friends on Campus Radar");
  });
});
