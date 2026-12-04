import { CAMPUS_BUILDINGS, UNNAMED_ANNEX, type CampusBuilding } from "@/constants/campus-buildings";

// One location reading, as the phone reports it. Only ever held in memory for this calculation:
// never stored, logged or sent (CLAUDE.md privacy rules 1 and 3).
export type Reading = {
  latitude: number;
  longitude: number;
  // Android's "accuracy": the radius in metres the true position is within, with 68 %
  // probability. null when the phone doesn't say.
  accuracy: number | null;
};

// The thresholds below are first guesses from the campus layout (most neighbouring buildings
// are 4–15 m apart) and are meant to be tuned after the test walk (issue #27).

// Readings less precise than this are ignored: the circle around them would cover several
// buildings. Indoors, Wi-Fi-assisted readings are usually 5–25 m.
export const MAX_ACCURACY_M = 30;
// Outside every outline (outdoors, or a reading that drifted out of the building), the nearest
// building still counts if it's this close…
export const MAX_OUTSIDE_DISTANCE_M = 20;
// …and clearly nearer than the second nearest. Halfway between two buildings says nothing.
export const MIN_LEAD_M = 5;

export type BuildingResult =
  | { kind: "building"; building: CampusBuilding; inside: boolean }
  | { kind: "none"; reason: "inaccurate" | "between" | "far" | "unnamed" };

// Picks the building the reading is in (or right next to), or none when it can't be told
// reliably. The goal is accuracy: no building is better than a wrong one.
export function pickBuilding(
  reading: Reading,
  buildings: readonly CampusBuilding[] = CAMPUS_BUILDINGS,
  annex: readonly (readonly [number, number])[] = UNNAMED_ANNEX,
): BuildingResult {
  if (reading.accuracy === null || reading.accuracy > MAX_ACCURACY_M) {
    return { kind: "none", reason: "inaccurate" };
  }

  const toLocal = localProjection(reading.latitude);
  const point = toLocal([reading.latitude, reading.longitude]);
  const outlines = [
    ...buildings.map((building) => ({ building, ring: building.outline.map(toLocal) })),
    { building: null, ring: annex.map(toLocal) },
  ];

  const inside = outlines.find((o) => o.ring.length >= 3 && isInside(point, o.ring));
  if (inside !== undefined) {
    return inside.building === null
      ? { kind: "none", reason: "unnamed" }
      : { kind: "building", building: inside.building, inside: true };
  }

  const byDistance = outlines
    .map((o) => ({ building: o.building, distance: distanceToRing(point, o.ring) }))
    .sort((a, b) => a.distance - b.distance);
  const [nearest, second] = byDistance;
  if (nearest === undefined || nearest.distance > MAX_OUTSIDE_DISTANCE_M) {
    return { kind: "none", reason: "far" };
  }
  if (second !== undefined && second.distance - nearest.distance < MIN_LEAD_M) {
    return { kind: "none", reason: "between" };
  }
  if (nearest.building === null) {
    return { kind: "none", reason: "unnamed" };
  }
  return { kind: "building", building: nearest.building, inside: false };
}

export function buildingLabel(id: string, buildings: readonly CampusBuilding[] = CAMPUS_BUILDINGS): string {
  // An id this app version doesn't know (from a newer version) is still shown.
  return buildings.find((b) => b.id === id)?.label ?? `building ${id}`;
}

type Point = { x: number; y: number };

// Metres east (x) and north (y) of a reference point. Flat-earth maths is accurate to
// centimetres across a campus a few hundred metres wide.
function localProjection(refLatitude: number): (p: readonly [number, number]) => Point {
  const metresPerDegree = 111_320;
  const cosLat = Math.cos((refLatitude * Math.PI) / 180);
  return ([lat, lon]) => ({ x: lon * metresPerDegree * cosLat, y: lat * metresPerDegree });
}

// Ray casting: count how often a line going east from the point crosses the outline.
function isInside(p: Point, ring: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i];
    const b = ring[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

function distanceToRing(p: Point, ring: Point[]): number {
  let min = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    min = Math.min(min, distanceToSegment(p, ring[j], ring[i]));
  }
  return min;
}

function distanceToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSquared));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}
