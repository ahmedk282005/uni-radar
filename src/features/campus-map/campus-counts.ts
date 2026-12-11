import type { InfoText } from "@/components/ui/InfoButton";
import { strings } from "@/lib/i18n/strings";

import { campusMapStrings } from "./strings";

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
  return strings(campusMapStrings).total(total);
}

// Under it: the people the map can't put in a building, or nothing when there are none.
export function somewhereText(count: number): string | null {
  return count === 0 ? null : strings(campusMapStrings).somewhere(count);
}

// A building's number, written out for the sheet and screen readers: "2 people", "nobody".
export function peopleText(count: number): string {
  return strings(campusMapStrings).people(count);
}

// Behind the ⓘ on the map.
export function campusMapInfo(): InfoText {
  const s = strings(campusMapStrings);
  return { title: s.infoTitle, text: [s.info1, s.info2, s.info3] };
}

// How strongly a building glows on the map (#286): 0 for nobody, otherwise from 0.35 (one person)
// up to 1 for the busiest building right now, so the busiest stand out without the quiet ones
// disappearing. Follows the map's own numbers: floats ("I'm here") carry no building.
export function glowStrength(count: number, busiest: number): number {
  if (count <= 0 || busiest <= 0) {
    return 0;
  }
  return 0.35 + 0.65 * (Math.min(count, busiest) / busiest);
}
