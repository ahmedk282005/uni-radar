import type { MenuDay } from "@/features/mensa/types";
import { setLanguageForTests } from "@/lib/i18n/strings";

import { happyHourReminders, MAX_REMINDERS, mensaReminders, parseReminderSettings, planReminders } from "./reminder-plan";

function meal(id: number, name: string, category: string) {
  return { id, name, category, studentPrice: 3.2, notes: [] };
}

const WEDNESDAY: MenuDay = {
  date: "2026-12-09",
  closed: false,
  meals: [
    meal(1, "Pasta-Bar (Gl)", "Pastabar"),
    meal(2, "Schnitzel (Sf,GlW) mit Pommes", "CampusKlassiker"),
    meal(3, "Linsencurry (Se)", "CampusVital"),
    meal(4, "Kürbissuppe", "Pottkieker"),
  ],
};
const THURSDAY: MenuDay = { date: "2026-12-10", closed: false, meals: [meal(5, "Gemüse-Bar", "Gemüsebar")] };
const FRIDAY_CLOSED: MenuDay = { date: "2026-12-11", closed: true, meals: [meal(6, "Fisch", "CampusKlassiker")] };
const MONDAY_EMPTY: MenuDay = { date: "2026-12-14", closed: false, meals: [] };

const ON = { mensa: true, happyHour: [] };

describe("mensaReminders", () => {
  afterEach(() => setLanguageForTests("en"));

  it("names the first main dish at 11:00 and two more, without the allergen codes", () => {
    const [reminder] = mensaReminders([WEDNESDAY]);
    expect(reminder.id).toBe("reminder-mensa-2026-12-09");
    expect(reminder.at).toEqual(new Date(2026, 11, 9, 11, 0));
    expect(reminder.title).toBe("🍽 Today at the Mensa: Schnitzel mit Pommes");
    expect(reminder.body).toBe("Also: Linsencurry · Kürbissuppe");
    expect(reminder.kind).toBe("mensa");
    expect(reminder.categoryId).toBe("mensa-lunch");
  });

  it("asks who's coming when there's only one dish", () => {
    expect(mensaReminders([THURSDAY])[0].body).toBe("Who's coming to lunch?");
  });

  it("skips closed days and days without dishes", () => {
    expect(mensaReminders([FRIDAY_CLOSED, MONDAY_EMPTY])).toEqual([]);
  });

  it("speaks German, leaving the dishes as the menu writes them", () => {
    setLanguageForTests("de");
    const [reminder] = mensaReminders([WEDNESDAY]);
    expect(reminder.title).toBe("🍽 Heute in der Mensa: Schnitzel mit Pommes");
    expect(reminder.body).toBe("Außerdem: Linsencurry · Kürbissuppe");
  });

  it("cuts very long dish names short", () => {
    const long = { ...THURSDAY, meals: [meal(7, "Hähnchenbrust mit Kräuterkruste, Rahmsoße, Brokkoli und Reis", "CampusSpezial")] };
    expect(mensaReminders([long])[0].title).toBe("🍽 Today at the Mensa: Hähnchenbrust mit Kräuterkruste, Rahmsoße…");
  });
});

describe("planReminders", () => {
  const days = [WEDNESDAY, THURSDAY, FRIDAY_CLOSED, MONDAY_EMPTY];

  it("sets nothing while the reminder is off", () => {
    expect(planReminders({ mensa: false, happyHour: [] }, days, new Date(2026, 11, 9, 8, 0))).toEqual([]);
  });

  it("sets every coming day, soonest first", () => {
    const ids = planReminders(ON, [THURSDAY, WEDNESDAY], new Date(2026, 11, 9, 8, 0)).map((r) => r.id);
    expect(ids).toEqual(["reminder-mensa-2026-12-09", "reminder-mensa-2026-12-10"]);
  });

  it("leaves out today once 11:00 has passed, and days before today", () => {
    const ids = planReminders(ON, days, new Date(2026, 11, 9, 11, 0)).map((r) => r.id);
    expect(ids).toEqual(["reminder-mensa-2026-12-10"]);
    expect(planReminders(ON, days, new Date(2026, 11, 12, 9, 0))).toEqual([]);
  });

  it("never sets more than the phone can keep", () => {
    const many: MenuDay[] = Array.from({ length: 40 }, (_, i) => ({
      ...THURSDAY,
      date: `2027-01-${String(i + 1).padStart(2, "0")}`,
    })).filter((day) => Number(day.date.slice(8)) <= 31);
    const more = [...many, ...many.map((day) => ({ ...day, date: day.date.replace("2027-01", "2027-02") }))];
    expect(planReminders(ON, more, new Date(2026, 11, 9)).length).toBe(MAX_REMINDERS);
  });
});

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
    expect(first[0].categoryId).toBeNull();
  });

  it("uses Friday's earlier times, skips the weekend and the Christmas closures", () => {
    const at = (id: string) => happyHourReminders(["cafeteria", "insgruene"], WEDNESDAY_MORNING).find((r) => r.id === id)?.at;
    expect(at("reminder-happy-cafeteria-2026-12-11")).toEqual(new Date(2026, 11, 11, 14, 30));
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

describe("planReminders with happy hour", () => {
  it("mixes both kinds, soonest first, and drops the ones already past", () => {
    const now = new Date(2026, 11, 9, 15, 30);
    const ids = planReminders({ mensa: true, happyHour: ["cafeteria"] }, [WEDNESDAY, THURSDAY], now).map((r) => r.id);
    expect(ids.slice(0, 3)).toEqual([
      "reminder-mensa-2026-12-10",
      "reminder-happy-cafeteria-2026-12-10",
      "reminder-happy-cafeteria-2026-12-11",
    ]);
  });
});

describe("parseReminderSettings", () => {
  it("reads what was saved", () => {
    expect(parseReminderSettings(JSON.stringify({ mensa: true, happyHour: ["insgruene"] }))).toEqual({
      mensa: true,
      happyHour: ["insgruene"],
    });
  });

  it("reads settings saved before happy hour existed", () => {
    expect(parseReminderSettings(JSON.stringify({ mensa: true }))).toEqual({ mensa: true, happyHour: [] });
  });

  it("counts anything unreadable as off", () => {
    const off = { mensa: false, happyHour: [] };
    expect(parseReminderSettings(null)).toEqual(off);
    expect(parseReminderSettings("not json")).toEqual(off);
    expect(parseReminderSettings(JSON.stringify({ mensa: "yes", happyHour: "cafeteria" }))).toEqual(off);
    expect(parseReminderSettings(JSON.stringify({ happyHour: ["pizzabar"] }))).toEqual(off);
    expect(parseReminderSettings("null")).toEqual(off);
  });
});
