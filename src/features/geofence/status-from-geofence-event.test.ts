import { INNER_CIRCLE_ID, OUTER_CIRCLE_ID } from "@/constants/campus";
import type { SharedStatus } from "@/features/presence/types";

import { statusFromGeofenceEvent, type GeofenceTransition } from "./status-from-geofence-event";

type GeofenceEvent = [GeofenceTransition, string];

const ENTER_INNER: GeofenceEvent = ["enter", INNER_CIRCLE_ID];
const EXIT_INNER: GeofenceEvent = ["exit", INNER_CIRCLE_ID];
const ENTER_OUTER: GeofenceEvent = ["enter", OUTER_CIRCLE_ID];
const EXIT_OUTER: GeofenceEvent = ["exit", OUTER_CIRCLE_ID];

// Plays events in order the way the background task will: a null result keeps the status.
function statusAfter(start: SharedStatus, events: GeofenceEvent[]): SharedStatus {
  let status = start;
  for (const [transition, circleId] of events) {
    status = statusFromGeofenceEvent(transition, circleId) ?? status;
  }
  return status;
}

describe("statusFromGeofenceEvent", () => {
  test("entering the inner circle means at uni", () => {
    expect(statusFromGeofenceEvent("enter", INNER_CIRCLE_ID)).toBe("at_uni");
  });

  test("leaving the outer circle means not at uni", () => {
    expect(statusFromGeofenceEvent("exit", OUTER_CIRCLE_ID)).toBe("not_at_uni");
  });

  test("leaving the inner circle changes nothing", () => {
    expect(statusFromGeofenceEvent("exit", INNER_CIRCLE_ID)).toBeNull();
  });

  test("entering the outer circle changes nothing", () => {
    expect(statusFromGeofenceEvent("enter", OUTER_CIRCLE_ID)).toBeNull();
  });

  test("an unknown or missing circle changes nothing", () => {
    expect(statusFromGeofenceEvent("enter", "somewhere-else")).toBeNull();
    expect(statusFromGeofenceEvent("exit", "somewhere-else")).toBeNull();
    expect(statusFromGeofenceEvent("enter", undefined)).toBeNull();
    expect(statusFromGeofenceEvent("exit", undefined)).toBeNull();
  });
});

describe("a walk to campus and back", () => {
  test("you only count as at uni once you reach the inner circle", () => {
    expect(statusAfter("not_at_uni", [ENTER_OUTER])).toBe("not_at_uni");
    expect(statusAfter("not_at_uni", [ENTER_OUTER, ENTER_INNER])).toBe("at_uni");
  });

  test("you only count as gone once you leave the outer circle", () => {
    expect(statusAfter("at_uni", [EXIT_INNER])).toBe("at_uni");
    expect(statusAfter("at_uni", [EXIT_INNER, EXIT_OUTER])).toBe("not_at_uni");
  });

  test("GPS wobbling across the inner edge doesn't flicker", () => {
    const wobble = [EXIT_INNER, ENTER_INNER, EXIT_INNER, ENTER_INNER, EXIT_INNER];
    expect(statusAfter("at_uni", wobble)).toBe("at_uni");
  });

  test("GPS wobbling across the outer edge doesn't flicker", () => {
    const wobble = [ENTER_OUTER, EXIT_OUTER, ENTER_OUTER, EXIT_OUTER, ENTER_OUTER];
    expect(statusAfter("not_at_uni", wobble)).toBe("not_at_uni");
  });
});

// Registering the circles makes the phone report straight away where you are relative to each.
// CAMPUS_CIRCLES already filters out the events the rule ignores; these tests show the rule
// would still be right if a phone reported them anyway.
describe("the immediate report when the circles are registered", () => {
  test("inside the inner circle: at uni", () => {
    expect(statusAfter("not_at_uni", [ENTER_INNER, ENTER_OUTER])).toBe("at_uni");
  });

  test("outside the outer circle: not at uni", () => {
    expect(statusAfter("at_uni", [EXIT_INNER, EXIT_OUTER])).toBe("not_at_uni");
  });

  test("in the ring between them: the status stays as it was", () => {
    expect(statusAfter("at_uni", [EXIT_INNER, ENTER_OUTER])).toBe("at_uni");
    expect(statusAfter("not_at_uni", [EXIT_INNER, ENTER_OUTER])).toBe("not_at_uni");
  });
});
