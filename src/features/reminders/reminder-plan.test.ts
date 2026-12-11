import { setLanguageForTests } from "@/lib/i18n/strings";

import { happyHourReminders, parseReminderSettings, planReminders } from "./reminder-plan";

describe("happyHourReminders", () => {
  afterEach(() => setLanguageForTests("en"));

  // Wednesday, Dec 9, 2026, in the morning.
  const WEDNESDAY_MORNING = new Date(2026, 11, 9, 9, 0);

  it("reminds 15 minutes before, per place, on weekdays", () => {
    const reminders = happyHourReminders(["cafeteria", "insgruene"], WEDNESDAY_MORNING);
    const first = reminders.slice(0, 2);
    expect(first.map((r) => r.id)).toEqual(["reminder-happy-cafeteria-2026-12-09", "reminder-happy-insgruene-2026-12-09"]);
    expect(first[0].at).toEqual(new Date(2026, 11, 9, 15, 0));
    expect(first[1].at).toEqual(new Date(2026, 11, 9, 17, 30));
    expect(first[0].title).toBe("🥗 Happy hour at the Cafeteria in 15 min");
    expect(first[0].body).toBe("From 15:15: salad, pasta and vegetable bars, desserts and soups for half the price.");
    expect(first[1].body).toBe("From 17:45: snacks with toppings for half the price.");
    expect(first[0].kind).toBe("happy-hour");
  });

  it("uses 15:15 on Fridays at the Cafeteria, Café insgrüne's earlier Friday time, skips the weekend and the Christmas closures", () => {
    const at = (id: string) => happyHourReminders(["cafeteria", "insgruene"], WEDNESDAY_MORNING).find((r) => r.id === id)?.at;
    expect(at("reminder-happy-cafeteria-2026-12-11")).toEqual(new Date(2026, 11, 11, 15, 0));
    expect(at("reminder-happy-insgruene-2026-12-11")).toEqual(new Date(2026, 11, 11, 16, 30));
    expect(at("reminder-happy-cafeteria-2026-12-12")).toBeUndefined();
    expect(at("reminder-happy-cafeteria-2026-12-13")).toBeUndefined();
    // Dec 18: the Cafeteria closes at 14:30, Café insgrüne is already closed for the holidays.
    expect(at("reminder-happy-cafeteria-2026-12-18")).toEqual(new Date(2026, 11, 18, 14, 0));
    expect(at("reminder-happy-insgruene-2026-12-18")).toBeUndefined();
    expect(at("reminder-happy-cafeteria-2026-12-21")).toBeUndefined();
  });

  it("only reminds about the chosen places", () => {
    const reminders = happyHourReminders(["insgruene"], WEDNESDAY_MORNING);
    expect(reminders.length).toBeGreaterThan(0);
    expect(reminders.every((r) => r.id.includes("insgruene"))).toBe(true);
    expect(happyHourReminders([], WEDNESDAY_MORNING)).toEqual([]);
  });

  it("speaks German", () => {
    setLanguageForTests("de");
    const [reminder] = happyHourReminders(["insgruene"], WEDNESDAY_MORNING);
    expect(reminder.title).toBe("🥪 Happy Hour im Café insgrüne in 15 Min.");
    expect(reminder.body).toBe("Ab 17:45: belegte Snacks zum halben Preis.");
  });
});

describe("planReminders", () => {
  it("sets nothing while the reminder is off", () => {
    expect(planReminders({ happyHour: false }, new Date(2026, 11, 9, 8, 0))).toEqual([]);
  });

  it("sets the coming ones, soonest first, and drops the ones already past", () => {
    const now = new Date(2026, 11, 9, 15, 30);
    const ids = planReminders({ happyHour: true }, now).map((r) => r.id);
    expect(ids.slice(0, 3)).toEqual([
      "reminder-happy-insgruene-2026-12-09",
      "reminder-happy-cafeteria-2026-12-10",
      "reminder-happy-insgruene-2026-12-10",
    ]);
  });
});

describe("parseReminderSettings", () => {
  it("reads what was saved", () => {
    expect(parseReminderSettings(JSON.stringify({ happyHour: true }))).toEqual({ happyHour: true });
    expect(parseReminderSettings(JSON.stringify({ happyHour: false }))).toEqual({ happyHour: false });
  });

  it("turns an old list of places into on for both (Dec 11)", () => {
    expect(parseReminderSettings(JSON.stringify({ happyHour: ["insgruene"] }))).toEqual({ happyHour: true });
    expect(parseReminderSettings(JSON.stringify({ happyHour: [] }))).toEqual({ happyHour: false });
  });

  it("ignores the Mensa switch saved before it was removed (#297)", () => {
    expect(parseReminderSettings(JSON.stringify({ mensa: true, happyHour: ["cafeteria"] }))).toEqual({ happyHour: true });
    expect(parseReminderSettings(JSON.stringify({ mensa: true }))).toEqual({ happyHour: false });
  });

  it("counts anything unreadable as off", () => {
    const off = { happyHour: false };
    expect(parseReminderSettings(null)).toEqual(off);
    expect(parseReminderSettings("not json")).toEqual(off);
    expect(parseReminderSettings(JSON.stringify({ happyHour: "cafeteria" }))).toEqual(off);
    expect(parseReminderSettings(JSON.stringify({ happyHour: ["pizzabar"] }))).toEqual(off);
    expect(parseReminderSettings("null")).toEqual(off);
  });
});
