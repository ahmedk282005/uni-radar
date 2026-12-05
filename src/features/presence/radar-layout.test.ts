import { MAX_ON_RADAR, nearestTurn, pointOnRing, radarSlots } from "./radar-layout";

describe("radarSlots", () => {
  it("is empty with nobody at uni", () => {
    expect(radarSlots(0)).toEqual([]);
  });

  it("puts one friend top right on the middle ring", () => {
    expect(radarSlots(1)).toEqual([{ kind: "friend", index: 0, ring: "middle", angle: 35 }]);
  });

  it("spaces friends evenly, latest arrival first, alternating rings", () => {
    expect(radarSlots(3)).toEqual([
      { kind: "friend", index: 0, ring: "middle", angle: 35 },
      { kind: "friend", index: 1, ring: "outer", angle: 155 },
      { kind: "friend", index: 2, ring: "middle", angle: 275 },
    ]);
  });

  it("shows everyone while they fit", () => {
    const slots = radarSlots(MAX_ON_RADAR);
    expect(slots).toHaveLength(MAX_ON_RADAR);
    expect(slots.every((slot) => slot.kind === "friend")).toBe(true);
  });

  it("turns the last place into +n when there are more", () => {
    const slots = radarSlots(9);
    expect(slots).toHaveLength(MAX_ON_RADAR);
    expect(slots.filter((slot) => slot.kind === "friend")).toHaveLength(MAX_ON_RADAR - 1);
    // 5 faces + "+4" = all 9 friends.
    expect(slots[MAX_ON_RADAR - 1]).toEqual({ kind: "more", count: 4, ring: "outer", angle: 335 });
  });

  it("gives the same places every time (no random scatter)", () => {
    expect(radarSlots(4)).toEqual(radarSlots(4));
  });
});

describe("pointOnRing", () => {
  it("measures clockwise from 12 o'clock, y pointing down", () => {
    expect(pointOnRing(0, 100)).toEqual({ x: 0, y: -100 });
    expect(pointOnRing(90, 100)).toEqual({ x: 100, y: 0 });
    expect(pointOnRing(180, 100)).toEqual({ x: 0, y: 100 });
    expect(pointOnRing(270, 100)).toEqual({ x: -100, y: 0 });
  });

  it("works for in-between angles", () => {
    expect(pointOnRing(45, 10)).toEqual({ x: 7.1, y: -7.1 });
  });
});

describe("nearestTurn", () => {
  it("goes the short way round, clockwise or back", () => {
    expect(nearestTurn(35, 155)).toBe(155);
    expect(nearestTurn(155, 35)).toBe(35);
    // 35° → 335° is 60° back, not 300° forward.
    expect(nearestTurn(35, 335)).toBe(-25);
    expect(nearestTurn(335, 35)).toBe(395);
  });

  it("starts from wherever earlier moves left the face", () => {
    expect(nearestTurn(395, 95)).toBe(455);
    expect(nearestTurn(-25, 275)).toBe(-85);
  });

  it("never turns more than half a circle", () => {
    for (let from = -720; from <= 720; from += 37) {
      for (let angle = 0; angle < 360; angle += 29) {
        const to = nearestTurn(from, angle);
        expect(Math.abs(to - from)).toBeLessThanOrEqual(180);
        expect((((to - angle) % 360) + 360) % 360).toBeCloseTo(0);
      }
    }
  });
});
