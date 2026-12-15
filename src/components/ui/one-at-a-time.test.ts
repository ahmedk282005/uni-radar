import { firstWanting } from "./one-at-a-time";

const ORDER = ["detection", "notifications", "building", "feedback"];

describe("firstWanting", () => {
  it("gives the turn to the first prompt in the order that wants it", () => {
    expect(firstWanting(ORDER, new Set(["feedback", "notifications"]))).toBe("notifications");
    expect(firstWanting(ORDER, new Set(["feedback"]))).toBe("feedback");
  });

  it("shows nothing when no prompt wants to", () => {
    expect(firstWanting(ORDER, new Set())).toBeNull();
  });

  it("never picks a prompt that isn't in the order", () => {
    expect(firstWanting(ORDER, new Set(["something-else"]))).toBeNull();
  });
});
