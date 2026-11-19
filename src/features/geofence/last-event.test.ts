import { INNER_CIRCLE_ID, OUTER_CIRCLE_ID } from "@/constants/campus";

import { describeGeofenceEvent, formatEventTime, formatLastEvent } from "./last-event";

// Months are 0-based in JavaScript: 10 = November.
const NOW = new Date(2026, 10, 19, 18, 0);

describe("describeGeofenceEvent", () => {
  test("the two events that change the status", () => {
    expect(describeGeofenceEvent("enter", INNER_CIRCLE_ID)).toBe("Arrived on campus");
    expect(describeGeofenceEvent("exit", OUTER_CIRCLE_ID)).toBe("Left campus");
  });

  test("the two events the circles shouldn't report, named so they stand out", () => {
    expect(describeGeofenceEvent("exit", INNER_CIRCLE_ID)).toBe("Left the inner circle");
    expect(describeGeofenceEvent("enter", OUTER_CIRCLE_ID)).toBe("Entered the outer circle");
  });

  test("an unknown circle", () => {
    expect(describeGeofenceEvent("enter", undefined)).toBe("Event from an unknown circle");
  });
});

describe("formatEventTime", () => {
  test("only the time for today", () => {
    expect(formatEventTime(new Date(2026, 10, 19, 9, 5), NOW)).toBe("09:05");
  });

  test("the date as well for an earlier day", () => {
    expect(formatEventTime(new Date(2026, 10, 18, 17, 42), NOW)).toBe("18.11. 17:42");
  });
});

describe("formatLastEvent", () => {
  test("puts what happened, when and the outcome in one line", () => {
    const event = {
      what: "Left campus",
      at: new Date(2026, 10, 19, 17, 42).toISOString(),
      outcome: "saved",
    };
    expect(formatLastEvent(event, NOW)).toBe("Left campus at 17:42 · saved");
  });
});
