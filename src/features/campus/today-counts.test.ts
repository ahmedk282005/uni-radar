// This test reads the migration file, so it needs Node's file functions (only here: the app's
// own code never runs in Node).
/// <reference types="node" />
import { readdirSync, readFileSync } from "fs";
import { join } from "path";

import { busiestSlot, MENSA_CALL_SLOTS } from "@/features/mensa/mensa-call";
import { setLanguageForTests } from "@/lib/i18n/strings";

import { CAMPUS_MOODS, moodName } from "./moods";
import { myChoice, parseTodayCounts, withMyChoice } from "./today-counts";

function migration(): string {
  const folder = join(__dirname, "../../../supabase/migrations");
  const file = readdirSync(folder).find((name) => name.endsWith("_campus_mood_mensa_call_early_bird.sql"));
  if (file === undefined) {
    throw new Error("campus mood migration not found");
  }
  return readFileSync(join(folder, file), "utf8");
}

// The quoted strings inside the first `array[ … ]` after `marker`.
function sqlArrayAfter(sql: string, marker: string): string[] {
  const start = sql.indexOf(marker);
  const open = sql.indexOf("array[", start);
  const close = sql.indexOf("]", open);
  return [...sql.slice(open, close).matchAll(/'([^']*)'/g)].map((match) => match[1]);
}

describe("the lists match the database", () => {
  it("moods", () => {
    expect(sqlArrayAfter(migration(), "create function private.campus_mood_choices()")).toEqual([...CAMPUS_MOODS]);
  });
  it("Mensa call times", () => {
    expect(sqlArrayAfter(migration(), "create function private.mensa_call_slots()")).toEqual([...MENSA_CALL_SLOTS]);
  });
  it("every mood has a name in both languages", () => {
    for (const language of ["en", "de"] as const) {
      setLanguageForTests(language);
      for (const mood of CAMPUS_MOODS) {
        expect(moodName(mood).length).toBeGreaterThan(0);
      }
    }
    setLanguageForTests("en");
  });
});

describe("parseTodayCounts", () => {
  it("reads the rows", () => {
    expect(parseTodayCounts([{ mood: "☕", people: 3, mine: true }], "mood", CAMPUS_MOODS)).toEqual([
      { choice: "☕", people: 3, mine: true },
    ]);
    expect(parseTodayCounts([{ slot: "12:00", people: 2, mine: false }], "slot", MENSA_CALL_SLOTS)).toEqual([
      { choice: "12:00", people: 2, mine: false },
    ]);
  });
  it("leaves out choices this version doesn't know", () => {
    expect(parseTodayCounts([{ mood: "🦖", people: 3, mine: false }], "mood", CAMPUS_MOODS)).toEqual([]);
  });
  it("refuses a broken answer", () => {
    expect(parseTodayCounts(null, "mood", CAMPUS_MOODS)).toBeNull();
    expect(parseTodayCounts([{ mood: "☕", people: "3", mine: false }], "mood", CAMPUS_MOODS)).toBeNull();
    expect(parseTodayCounts([null], "mood", CAMPUS_MOODS)).toBeNull();
  });
});

describe("withMyChoice", () => {
  const counts = [
    { choice: "☕" as const, people: 2, mine: true },
    { choice: "😵" as const, people: 1, mine: false },
  ];
  it("moves your pick", () => {
    expect(withMyChoice(counts, "😵", CAMPUS_MOODS)).toEqual([
      { choice: "☕", people: 1, mine: false },
      { choice: "😵", people: 2, mine: true },
    ]);
  });
  it("adds a new choice in list order", () => {
    expect(withMyChoice(counts, "📚", CAMPUS_MOODS).map((c) => c.choice)).toEqual(["☕", "📚", "😵"]);
  });
  it("takes your pick back and drops empty choices", () => {
    expect(withMyChoice([{ choice: "☕" as const, people: 1, mine: true }], null, CAMPUS_MOODS)).toEqual([]);
  });
  it("finds your pick", () => {
    expect(myChoice(counts)).toBe("☕");
    expect(myChoice([])).toBeNull();
  });
});

describe("busiestSlot", () => {
  it("is the time most people want, the earlier one on a tie", () => {
    expect(
      busiestSlot([
        { choice: "12:00", people: 3, mine: false },
        { choice: "12:30", people: 3, mine: false },
        { choice: "13:00", people: 1, mine: true },
      ])?.choice,
    ).toBe("12:00");
    expect(busiestSlot([])).toBeNull();
  });
});
