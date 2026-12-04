import { CAMPUS_BUILDINGS, type CampusBuilding } from "@/constants/campus-buildings";

import { buildingLabel, pickBuilding, type Reading } from "./nearest-building";

// A made-up street of two 40 m × 40 m buildings, 10 m apart, near the campus.
const LAT = 53.46;
const LON = 9.97;
const M_LAT = 1 / 111_320; // one metre north, in degrees
const M_LON = 1 / (111_320 * Math.cos((LAT * Math.PI) / 180)); // one metre east

function square(id: string, eastStart: number): CampusBuilding {
  const at = (east: number, north: number) => [LAT + north * M_LAT, LON + east * M_LON] as const;
  return {
    id,
    label: `Building ${id}`,
    outline: [at(eastStart, 0), at(eastStart + 40, 0), at(eastStart + 40, 40), at(eastStart, 40)],
  };
}

const WEST = square("W", 0); // 0–40 m east
const EAST = square("E", 50); // 50–90 m east
const ANNEX = square("annex", 200).outline; // 200–240 m east
const BUILDINGS = [WEST, EAST];

function reading(east: number, north: number, accuracy: number | null = 10): Reading {
  return { latitude: LAT + north * M_LAT, longitude: LON + east * M_LON, accuracy };
}

function pick(r: Reading) {
  const result = pickBuilding(r, BUILDINGS, ANNEX);
  return result.kind === "building" ? result.building.id : result.reason;
}

describe("pickBuilding", () => {
  test("inside a building", () => {
    expect(pick(reading(20, 20))).toBe("W");
    expect(pick(reading(70, 20))).toBe("E");
  });

  test("inside near the edge still counts as that building", () => {
    expect(pick(reading(39, 20))).toBe("W");
  });

  test("ignores readings that are too imprecise", () => {
    expect(pick(reading(20, 20, 31))).toBe("inaccurate");
    expect(pick(reading(20, 20, null))).toBe("inaccurate");
    expect(pick(reading(20, 20, 30))).toBe("W");
  });

  test("just outside one building, clearly nearer to it", () => {
    // 3 m west of W, 53 m from E.
    expect(pick(reading(-3, 20))).toBe("W");
  });

  test("in the gap between two buildings it can't tell", () => {
    expect(pick(reading(45, 20))).toBe("between");
    // 2 m from W, 8 m from E: only 6 m lead, enough.
    expect(pick(reading(42, 20))).toBe("W");
    // 4 m from W, 6 m from E: 2 m lead, not enough.
    expect(pick(reading(44, 20))).toBe("between");
  });

  test("too far from every building (outdoors, or off campus)", () => {
    expect(pick(reading(20, 70))).toBe("far");
    expect(pick(reading(-500, 20))).toBe("far");
  });

  test("the unnamed annex never gives a building", () => {
    expect(pick(reading(220, 20))).toBe("unnamed");
    expect(pick(reading(245, 20))).toBe("unnamed");
  });
});

describe("the real campus outlines", () => {
  function centreOf(b: CampusBuilding): Reading {
    const n = b.outline.length;
    return {
      latitude: b.outline.reduce((s, p) => s + p[0], 0) / n,
      longitude: b.outline.reduce((s, p) => s + p[1], 0) / n,
      accuracy: 10,
    };
  }

  test("every building has a unique id that fits presence.building (1–40 characters)", () => {
    const ids = CAMPUS_BUILDINGS.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
    ids.forEach((id) => expect(id.length).toBeGreaterThanOrEqual(1));
    ids.forEach((id) => expect(id.length).toBeLessThanOrEqual(40));
  });

  // The average of the corners lies inside for all of these (none is U-shaped enough to
  // put it in a courtyard), which also checks that no outline overlaps another.
  test.each(CAMPUS_BUILDINGS.filter((b) => !["E", "A", "C/D"].includes(b.id)).map((b) => [b.id, b] as const))(
    "a reading in the middle of %s finds %s",
    (id, building) => {
      const result = pickBuilding(centreOf(building));
      expect(result.kind === "building" ? result.building.id : result.reason).toBe(id);
    },
  );

  test("the Mensa (centre of campus, next to the library)", () => {
    const result = pickBuilding({ latitude: 53.46095, longitude: 9.9699, accuracy: 15 });
    expect(result.kind === "building" ? result.building.id : result.reason).toBe("I");
  });
});

describe("buildingLabel", () => {
  test("known ids get their friendly name", () => {
    expect(buildingLabel("I")).toBe("the Mensa (I)");
    expect(buildingLabel("K")).toBe("building K");
  });

  test("an id this version doesn't know is still shown", () => {
    expect(buildingLabel("Z")).toBe("building Z");
  });
});
