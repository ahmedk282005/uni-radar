import { ALL_TIPS_SEEN, currentTip, isLastTip, parseSeenTips, tipPosition, type TipId } from "./coach-tips";

const ALL_VISIBLE = new Set<TipId>(["you", "here", "plan"]);

describe("currentTip", () => {
  it("starts with the first tip", () => {
    expect(currentTip([], ALL_VISIBLE)?.id).toBe("you");
  });

  it("moves on once a tip was seen", () => {
    expect(currentTip(["you"], ALL_VISIBLE)?.id).toBe("here");
    expect(currentTip(["you", "here"], ALL_VISIBLE)?.id).toBe("plan");
  });

  it("shows nothing when all were seen", () => {
    expect(currentTip(ALL_TIPS_SEEN, ALL_VISIBLE)).toBeNull();
  });

  it("waits instead of skipping ahead when the next target isn't on screen", () => {
    expect(currentTip(["you", "here"], new Set<TipId>(["you", "here"]))).toBeNull();
  });
});

describe("tipPosition", () => {
  it("counts from 1", () => {
    expect(tipPosition("you")).toBe("Tip 1 of 3");
    expect(tipPosition("plan")).toBe("Tip 3 of 3");
  });

  it("knows the last tip", () => {
    expect(isLastTip("plan")).toBe(true);
    expect(isLastTip("you")).toBe(false);
  });
});

describe("parseSeenTips", () => {
  it("reads a stored list and ignores unknown entries", () => {
    expect(parseSeenTips('["here","nonsense","you"]')).toEqual(["you", "here"]);
  });

  it("treats missing or broken data as nothing seen", () => {
    expect(parseSeenTips(null)).toEqual([]);
    expect(parseSeenTips("{oops")).toEqual([]);
    expect(parseSeenTips('{"you":true}')).toEqual([]);
  });
});
