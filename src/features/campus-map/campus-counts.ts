import type { InfoText } from "@/components/ui/InfoButton";

// The campus map's numbers (#125) from `rpc("campus_counts")`
// (supabase/migrations/…_everyone_on_campus.sql): how many people in Everyone are in each building,
// and how many without a known building. Numbers only, never who.
export type CampusCounts = {
  // Everyone in Everyone at uni right now: the same total as the campus number.
  total: number;
  // Building id → people, only buildings with someone in them.
  byBuilding: ReadonlyMap<string, number>;
  // At uni without a building the map knows: the web, unclear readings, "Show my building" off.
  somewhere: number;
};

// Rows → counts. A building id this version doesn't draw counts as "somewhere on campus", so the
// numbers still add up to the total. Anything unexpected gives null, so the map shows an error
// instead of wrong numbers.
export function parseCampusCounts(data: unknown, knownIds: readonly string[]): CampusCounts | null {
  if (!Array.isArray(data)) {
    return null;
  }
  const byBuilding = new Map<string, number>();
  let total = 0;
  let somewhere = 0;
  for (const row of data) {
    if (typeof row !== "object" || row === null) {
      return null;
    }
    const { building, people } = row as { building?: unknown; people?: unknown };
    if (typeof people !== "number" || !Number.isInteger(people) || people < 0) {
      return null;
    }
    if (building !== null && typeof building !== "string") {
      return null;
    }
    total += people;
    if (building !== null && knownIds.includes(building)) {
      byBuilding.set(building, (byBuilding.get(building) ?? 0) + people);
    } else {
      somewhere += people;
    }
  }
  return { total, byBuilding, somewhere };
}

// The line at the top of the map.
export function mapTotalText(total: number): string {
  if (total === 0) {
    return "Nobody at TUHH right now";
  }
  return total === 1 ? "1 person at TUHH right now" : `${total} people at TUHH right now`;
}

// Under it: the people the map can't put in a building, or nothing when there are none.
export function somewhereText(count: number): string | null {
  return count === 0 ? null : `${count} somewhere on campus`;
}

// A building's number, written out for the sheet and screen readers: "2 people", "nobody".
export function peopleText(count: number): string {
  if (count === 0) {
    return "Nobody here right now";
  }
  return count === 1 ? "1 person here right now" : `${count} people here right now`;
}

// Behind the ⓘ on the map.
export const CAMPUS_MAP_INFO: InfoText = {
  title: "Campus map",
  text: [
    "How many people using Campus Radar are in each TUHH building right now. Nobody is named and nobody is drawn as a dot: only numbers.",
    "A building only counts people who share their building (Settings → Location → “Show my building”). Everyone else at uni is “somewhere on campus”.",
    "Ghost mode is never counted, and nor is anyone who turned off “Show me in Everyone”.",
  ],
};
