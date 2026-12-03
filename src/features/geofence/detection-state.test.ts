import {
  getBackgroundProblem,
  getDetectionState,
  getForegroundProblem,
} from "./detection-state";

describe("getDetectionState", () => {
  test("on when registered, allowed and location is on", () => {
    const check = { isRegistered: true, hasPermissions: true, isLocationOn: true };
    expect(getDetectionState(check)).toBe("on");
  });

  test("off when not registered, even if a permission or location is missing", () => {
    const check = { isRegistered: false, hasPermissions: false, isLocationOn: false };
    expect(getDetectionState(check)).toBe("off");
  });

  test("needs permission when it was taken back after turning detection on", () => {
    const check = { isRegistered: true, hasPermissions: false, isLocationOn: true };
    expect(getDetectionState(check)).toBe("needs-permission");
  });

  test("location off when the phone's location setting is off", () => {
    const check = { isRegistered: true, hasPermissions: true, isLocationOn: false };
    expect(getDetectionState(check)).toBe("location-off");
  });

  test("a missing permission is reported before location being off", () => {
    const check = { isRegistered: true, hasPermissions: false, isLocationOn: false };
    expect(getDetectionState(check)).toBe("needs-permission");
  });
});

describe("getForegroundProblem", () => {
  test("no problem with precise location", () => {
    expect(getForegroundProblem({ granted: true, android: { accuracy: "fine" } })).toBeNull();
  });

  test("refused access is a problem", () => {
    expect(getForegroundProblem({ granted: false })).toContain("needs location access");
  });

  test("approximate location is a problem", () => {
    const foreground = { granted: true, android: { accuracy: "coarse" as const } };
    expect(getForegroundProblem(foreground)).toContain("precise location");
  });
});

describe("getBackgroundProblem", () => {
  test("no problem when granted", () => {
    expect(getBackgroundProblem({ granted: true })).toBeNull();
  });

  test("not granted is a problem", () => {
    expect(getBackgroundProblem({ granted: false })).toContain("Allow all the time");
  });
});
