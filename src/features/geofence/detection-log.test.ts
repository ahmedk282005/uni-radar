import { INNER_CIRCLE_ID, OUTER_CIRCLE_ID } from "@/constants/campus";

import { appendEntry, describeGeofenceEvent, formatEntry, MAX_LOG_ENTRIES } from "./detection-log";

describe("appendEntry", () => {
  it("puts the newest entry first and caps the length", () => {
    let log = appendEntry([], { at: "a", text: "first" });
    log = appendEntry(log, { at: "b", text: "second" });
    expect(log.map((e) => e.text)).toEqual(["second", "first"]);

    for (let i = 0; i < MAX_LOG_ENTRIES + 5; i++) {
      log = appendEntry(log, { at: String(i), text: `entry ${i}` });
    }
    expect(log).toHaveLength(MAX_LOG_ENTRIES);
    expect(log[0].text).toBe(`entry ${MAX_LOG_ENTRIES + 4}`);
  });
});

describe("describeGeofenceEvent", () => {
  it("names the circle and the side", () => {
    expect(describeGeofenceEvent("enter", INNER_CIRCLE_ID)).toBe("Inner circle: inside");
    expect(describeGeofenceEvent("exit", OUTER_CIRCLE_ID)).toBe("Outer circle: outside");
    expect(describeGeofenceEvent("exit", undefined)).toBe("Unknown circle: outside");
  });
});

describe("formatEntry", () => {
  it("prefixes the time", () => {
    const now = new Date(2026, 11, 3, 18, 0);
    expect(formatEntry({ at: new Date(2026, 11, 3, 17, 42).toISOString(), text: "Saved: at uni" }, now)).toBe(
      "17:42  Saved: at uni",
    );
  });
});
