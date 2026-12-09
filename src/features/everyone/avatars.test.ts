// This test reads the migration file, so it needs Node's file functions (only here: the app's
// own code never runs in Node).
/// <reference types="node" />
import { readdirSync, readFileSync } from "fs";
import { join } from "path";

import { CAMPUS_BUILDINGS } from "@/constants/campus-buildings";

import { EVERYONE_AVATARS, isEveryoneAvatar } from "./avatars";

// The migration that defines the avatar list and the building ids the campus map may show.
function everyoneMigration(): string {
  const folder = join(__dirname, "../../../supabase/migrations");
  const file = readdirSync(folder).find((name) => name.endsWith("_everyone_on_campus.sql"));
  if (file === undefined) {
    throw new Error("everyone_on_campus migration not found");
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

describe("Everyone avatars", () => {
  it("are the same list, in the same order, as the database's", () => {
    expect(sqlArrayAfter(everyoneMigration(), "private.everyone_avatar_choices()")).toEqual([...EVERYONE_AVATARS]);
  });

  it("has no doubles", () => {
    expect(new Set(EVERYONE_AVATARS).size).toBe(EVERYONE_AVATARS.length);
  });

  it("are single emojis without variation selectors, so they look the same everywhere", () => {
    for (const avatar of EVERYONE_AVATARS) {
      expect([...avatar]).toHaveLength(1);
    }
  });

  it("recognises only avatars from the list", () => {
    expect(isEveryoneAvatar("🦊")).toBe(true);
    expect(isEveryoneAvatar("💩")).toBe(false);
    expect(isEveryoneAvatar("Lena")).toBe(false);
    expect(isEveryoneAvatar(null)).toBe(false);
  });
});

describe("campus map building ids", () => {
  it("are the ids the app knows, so a building never goes missing from the map", () => {
    const sql = everyoneMigration();
    const ids = sqlArrayAfter(sql, "when p.building = any (");
    expect(ids).toEqual(CAMPUS_BUILDINGS.map((building) => building.id));
  });
});
