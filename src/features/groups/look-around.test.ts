import { parseLookedAround, shouldShowStartScreen, withLookedAround } from "./look-around";

describe("parseLookedAround", () => {
  it("reads a stored list and drops anything that isn't an id", () => {
    expect(parseLookedAround(JSON.stringify(["a", 3, "b"]))).toEqual(["a", "b"]);
  });

  it("treats nothing stored or broken data as nobody", () => {
    expect(parseLookedAround(null)).toEqual([]);
    expect(parseLookedAround("{oops")).toEqual([]);
    expect(parseLookedAround(JSON.stringify({ a: 1 }))).toEqual([]);
  });
});

describe("withLookedAround", () => {
  it("adds an id once", () => {
    expect(withLookedAround(["a"], "b")).toEqual(["a", "b"]);
    expect(withLookedAround(["a"], "a")).toEqual(["a"]);
  });
});

describe("shouldShowStartScreen", () => {
  it("shows for someone alone who hasn't chosen to look around", () => {
    expect(shouldShowStartScreen({ hasPeople: false, lookedAround: [], userId: "me" })).toBe(true);
  });

  it("lets someone alone in after 'Look around first' on this phone", () => {
    expect(shouldShowStartScreen({ hasPeople: false, lookedAround: ["me"], userId: "me" })).toBe(false);
  });

  it("is per account: another account on the phone still sees it", () => {
    expect(shouldShowStartScreen({ hasPeople: false, lookedAround: ["other"], userId: "me" })).toBe(true);
  });

  it("never shows for someone with people", () => {
    expect(shouldShowStartScreen({ hasPeople: true, lookedAround: [], userId: "me" })).toBe(false);
  });
});
