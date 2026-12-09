import type { MenuDay } from "@/features/mensa/types";
import { setLanguageForTests } from "@/lib/i18n/strings";

import { MAX_REMINDERS, mensaReminders, parseReminderSettings, planReminders } from "./reminder-plan";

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

const ON = { mensa: true };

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
    expect(planReminders({ mensa: false }, days, new Date(2026, 11, 9, 8, 0))).toEqual([]);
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

describe("parseReminderSettings", () => {
  it("reads what was saved", () => {
    expect(parseReminderSettings(JSON.stringify({ mensa: true }))).toEqual({ mensa: true });
  });

  it("counts anything unreadable as off", () => {
    expect(parseReminderSettings(null)).toEqual({ mensa: false });
    expect(parseReminderSettings("not json")).toEqual({ mensa: false });
    expect(parseReminderSettings(JSON.stringify({ mensa: "yes" }))).toEqual({ mensa: false });
    expect(parseReminderSettings("null")).toEqual({ mensa: false });
  });
});
