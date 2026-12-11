import {
  dateKey,
  dayDateLine,
  dayHeadline,
  dayTitle,
  defaultDayKey,
  dietOf,
  formatPrice,
  mealCodes,
  mealTitle,
  needsRefresh,
  otherNotes,
  smallPrint,
  parseMenuDays,
  splitMeals,
  upcomingDays,
} from "./menu";
import type { Meal, MenuDay } from "./types";

function meal(overrides: Partial<Meal> = {}): Meal {
  return { id: 1, name: "Tofu-Gemüse-Topf", category: "Pottkieker", studentPrice: 2.2, notes: [], ...overrides };
}

function day(date: string, overrides: Partial<MenuDay> = {}): MenuDay {
  return { date, closed: false, meals: [meal()], ...overrides };
}

// Tuesday 8 December 2026, local time.
const TUESDAY_NOON = new Date(2026, 11, 8, 12, 0);
const TUESDAY_AFTERNOON = new Date(2026, 11, 8, 15, 30);

describe("parseMenuDays", () => {
  it("reads OpenMensa's days with their dishes", () => {
    const json = [
      {
        date: "2026-12-08",
        closed: false,
        meals: [
          {
            id: 42,
            name: " Blumenkohl-Korma mit Reis ",
            category: "Pottkieker",
            prices: { students: 2.2, employees: 3.5, pupils: null, others: 4.8 },
            notes: ["Vegan", "enthält keine laktosehaltigen Lebensmittel"],
          },
        ],
      },
    ];
    expect(parseMenuDays(json)).toEqual([
      {
        date: "2026-12-08",
        closed: false,
        meals: [
          {
            id: 42,
            name: "Blumenkohl-Korma mit Reis",
            category: "Pottkieker",
            studentPrice: 2.2,
            notes: ["Vegan", "enthält keine laktosehaltigen Lebensmittel"],
          },
        ],
      },
    ]);
  });

  it("skips entries that don't look like days or dishes instead of failing", () => {
    const json = [
      { date: "not a date", meals: [] },
      "garbage",
      { date: "2026-12-09", closed: true },
      { date: "2026-12-10", meals: [{ id: "x", name: 3 }, { id: 7, name: "Spätzle", prices: null, notes: [1, "Ei"] }] },
    ];
    expect(parseMenuDays(json)).toEqual([
      { date: "2026-12-09", closed: true, meals: [] },
      {
        date: "2026-12-10",
        closed: false,
        meals: [{ id: 7, name: "Spätzle", category: "", studentPrice: null, notes: ["Ei"] }],
      },
    ]);
  });

  it("rejects an answer that isn't a list", () => {
    expect(() => parseMenuDays({ error: "not found" })).toThrow();
  });
});

describe("dateKey", () => {
  it("uses the phone's local day", () => {
    expect(dateKey(new Date(2026, 0, 5, 0, 30))).toBe("2026-01-05");
  });
});

describe("upcomingDays", () => {
  it("keeps today and later days that are open and have dishes, in date order", () => {
    const days = [
      day("2026-12-10"),
      day("2026-12-07"),
      day("2026-12-08"),
      day("2026-12-09", { closed: true }),
      day("2026-12-11", { meals: [] }),
    ];
    expect(upcomingDays(days, TUESDAY_NOON).map((d) => d.date)).toEqual(["2026-12-08", "2026-12-10"]);
  });
});

describe("defaultDayKey", () => {
  const days = [day("2026-12-08"), day("2026-12-09")];

  it("opens on today before lunch is over", () => {
    expect(defaultDayKey(days, TUESDAY_NOON)).toBe("2026-12-08");
  });

  it("opens on the next day after 15:00", () => {
    expect(defaultDayKey(days, TUESDAY_AFTERNOON)).toBe("2026-12-09");
  });

  it("stays on today when no later menu is out yet", () => {
    expect(defaultDayKey([day("2026-12-08")], TUESDAY_AFTERNOON)).toBe("2026-12-08");
  });

  it("opens on the next day with a menu when today has none (weekend)", () => {
    const saturday = new Date(2026, 11, 12, 10, 0);
    expect(defaultDayKey([day("2026-12-14")], saturday)).toBe("2026-12-14");
  });

  it("has nothing to open without days", () => {
    expect(defaultDayKey([], TUESDAY_NOON)).toBeNull();
  });
});

describe("dayHeadline and dayDateLine", () => {
  it("names today and tomorrow, then the weekday", () => {
    expect(dayHeadline("2026-12-08", TUESDAY_NOON)).toBe("Today");
    expect(dayHeadline("2026-12-09", TUESDAY_NOON)).toBe("Tomorrow");
    expect(dayHeadline("2026-12-11", TUESDAY_NOON)).toBe("Friday");
  });

  it("adds the weekday to the date only where the headline doesn't name it", () => {
    expect(dayDateLine("2026-12-08", TUESDAY_NOON)).toBe("Tuesday 8.12.");
    expect(dayDateLine("2026-12-09", TUESDAY_NOON)).toBe("Wednesday 9.12.");
    expect(dayDateLine("2027-01-04", TUESDAY_NOON)).toBe("4.1.");
  });

  it("counts days right across a clock change", () => {
    const saturdayBeforeSwitch = new Date(2027, 2, 27, 12, 0);
    expect(dayHeadline("2027-03-29", saturdayBeforeSwitch)).toBe("Monday");
    expect(dayHeadline("2027-03-28", saturdayBeforeSwitch)).toBe("Tomorrow");
  });

  it("writes the day's title", () => {
    expect(dayTitle("2026-12-08")).toBe("Tuesday 8.12.");
  });
});

describe("splitMeals", () => {
  it("puts the bars below the main dishes", () => {
    const meals = [
      meal({ id: 1, category: "Pottkieker" }),
      meal({ id: 2, category: "Pastabar" }),
      meal({ id: 3, category: "CampusVital" }),
      meal({ id: 4, category: "Gemüsebar" }),
    ];
    const { mains, sides } = splitMeals(meals);
    expect(mains.map((m) => m.id)).toEqual([1, 3]);
    expect(sides.map((m) => m.id)).toEqual([2, 4]);
  });
});

describe("formatPrice", () => {
  it("writes euros the German way", () => {
    expect(formatPrice(2.2)).toBe("2,20 €");
    expect(formatPrice(0.9)).toBe("0,90 €");
    expect(formatPrice(4)).toBe("4,00 €");
  });

  it("has nothing to show without a price", () => {
    expect(formatPrice(null)).toBeNull();
  });
});

describe("dietOf and otherNotes", () => {
  it("finds vegan and vegetarian, vegan first", () => {
    expect(dietOf(meal({ notes: ["Vegan"] }))).toBe("vegan");
    expect(dietOf(meal({ notes: ["Vegetarisch", "Ei und Eierzeugnisse"] }))).toBe("vegetarian");
    expect(dietOf(meal({ notes: ["Vegetarisch", "Vegan"] }))).toBe("vegan");
    expect(dietOf(meal({ notes: ["Schwein"] }))).toBeNull();
  });

  it("keeps every other label word for word", () => {
    const notes = ["Vegan", "Sellerie und Sellerieerzeugnisse", "enthält keine laktosehaltigen Lebensmittel"];
    expect(otherNotes(meal({ notes }))).toEqual([
      "Sellerie und Sellerieerzeugnisse",
      "enthält keine laktosehaltigen Lebensmittel",
    ]);
  });
});

describe("needsRefresh", () => {
  it("loads without a menu", () => {
    expect(needsRefresh(null, TUESDAY_NOON)).toBe(true);
  });

  it("keeps a menu for an hour", () => {
    expect(needsRefresh(new Date(2026, 11, 8, 11, 30), TUESDAY_NOON)).toBe(false);
    expect(needsRefresh(new Date(2026, 11, 8, 11, 0), TUESDAY_NOON)).toBe(true);
  });

  it("loads again on a new day", () => {
    expect(needsRefresh(new Date(2026, 11, 7, 23, 50), new Date(2026, 11, 8, 0, 10))).toBe(true);
  });
});

describe("mealTitle and mealCodes", () => {
  const schnitzel = meal({
    name: "Schnitzeltag Aktion, Hähnchenbrust im Knuspermantel (GlW), Currysoße (Mi,Sf,GlW,GlG), Gemüsereis",
  });

  it("takes the code brackets out of the name", () => {
    expect(mealTitle(schnitzel)).toBe("Schnitzeltag Aktion, Hähnchenbrust im Knuspermantel, Currysoße, Gemüsereis");
  });

  it("keeps each code once, in order", () => {
    expect(mealCodes(schnitzel)).toEqual(["GlW", "Mi", "Sf", "GlG"]);
  });

  it("tidies spaces before commas", () => {
    const leberkaese = meal({ name: "Leberkäse im Ganzen gebacken , Zwiebelsoße , hausgemachtes Kartoffelpüree" });
    expect(mealTitle(leberkaese)).toBe("Leberkäse im Ganzen gebacken, Zwiebelsoße, hausgemachtes Kartoffelpüree");
    expect(mealCodes(leberkaese)).toEqual([]);
  });

  it("leaves real words in brackets alone", () => {
    const soup = meal({ name: "Linsensuppe (scharf), Brot (2,En)" });
    expect(mealTitle(soup)).toBe("Linsensuppe (scharf), Brot");
    expect(mealCodes(soup)).toEqual(["2", "En"]);
  });
});

describe("smallPrint", () => {
  it("lists the other labels, then the codes", () => {
    const tortellini = meal({ name: "Tortellini (Ei,Mi,GlW)", notes: ["Vegetarisch", "Ei und Eierzeugnisse"] });
    expect(smallPrint(tortellini)).toBe("Ei und Eierzeugnisse · Codes: Ei, Mi, GlW");
  });

  it("is empty for a dish with nothing but its diet", () => {
    expect(smallPrint(meal({ notes: ["Vegan"] }))).toBeNull();
  });
});
