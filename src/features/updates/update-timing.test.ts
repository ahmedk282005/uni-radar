import { MIN_AWAY_MS, MIN_BETWEEN_CHECKS_MS, shouldCheckForUpdate } from "./update-timing";

describe("shouldCheckForUpdate", () => {
  it("checks after a real time away when the last check is old enough", () => {
    expect(shouldCheckForUpdate(MIN_AWAY_MS, MIN_BETWEEN_CHECKS_MS)).toBe(true);
  });

  it("doesn't check after a short trip to a permission dialog or settings", () => {
    expect(shouldCheckForUpdate(30 * 1000, MIN_BETWEEN_CHECKS_MS)).toBe(false);
  });

  it("doesn't check again soon after the last check", () => {
    expect(shouldCheckForUpdate(MIN_AWAY_MS * 10, 60 * 1000)).toBe(false);
  });
});
