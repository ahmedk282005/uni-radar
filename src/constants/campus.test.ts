import type { LocationRegion } from "expo-location";

import { statusFromGeofenceEvent } from "@/features/geofence/status-from-geofence-event";

import { CAMPUS_CIRCLES, INNER_CIRCLE_ID, OUTER_CIRCLE_ID } from "./campus";

function findCircle(id: string): LocationRegion {
  const circle = CAMPUS_CIRCLES.find((candidate) => candidate.identifier === id);
  if (circle === undefined) {
    throw new Error(`No campus circle with the identifier ${id}`);
  }
  return circle;
}

const inner = findCircle(INNER_CIRCLE_ID);
const outer = findCircle(OUTER_CIRCLE_ID);

describe("CAMPUS_CIRCLES", () => {
  test("there are exactly the two circles", () => {
    expect(CAMPUS_CIRCLES).toHaveLength(2);
  });

  test("the outer circle fully contains the inner one", () => {
    expect(outer.latitude).toBe(inner.latitude);
    expect(outer.longitude).toBe(inner.longitude);
    expect(outer.radius).toBeGreaterThan(inner.radius);
  });

  test("the gap is wide enough that GPS wobble shouldn't cross both circles", () => {
    expect(outer.radius - inner.radius).toBeGreaterThanOrEqual(100);
  });

  test("the inner circle reports arriving, and only that", () => {
    expect(inner.notifyOnEnter).toBe(true);
    expect(statusFromGeofenceEvent("enter", inner.identifier)).toBe("at_uni");

    expect(inner.notifyOnExit).toBe(false);
    expect(statusFromGeofenceEvent("exit", inner.identifier)).toBeNull();
  });

  test("the outer circle reports leaving, and only that", () => {
    expect(outer.notifyOnExit).toBe(true);
    expect(statusFromGeofenceEvent("exit", outer.identifier)).toBe("not_at_uni");

    expect(outer.notifyOnEnter).toBe(false);
    expect(statusFromGeofenceEvent("enter", outer.identifier)).toBeNull();
  });
});
