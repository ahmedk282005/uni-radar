import { campusCountLabel, campusCountText, parseCampusCount } from "./campus-count";

describe("parseCampusCount", () => {
  it("reads the one row the database sends", () => {
    expect(parseCampusCount([{ bucket: "none", people: null }])).toEqual({ kind: "none" });
    expect(parseCampusCount([{ bucket: "few", people: null }])).toEqual({ kind: "few" });
    expect(parseCampusCount([{ bucket: "number", people: 37 }])).toEqual({ kind: "number", people: 37 });
    // A single object instead of a list works too.
    expect(parseCampusCount({ bucket: "number", people: 5 })).toEqual({ kind: "number", people: 5 });
  });

  it("never shows a number under 5, even if one arrives", () => {
    expect(parseCampusCount([{ bucket: "number", people: 4 }])).toBeNull();
    expect(parseCampusCount([{ bucket: "number", people: 1 }])).toBeNull();
  });

  it("gives null for anything it doesn't understand", () => {
    expect(parseCampusCount(null)).toBeNull();
    expect(parseCampusCount([])).toBeNull();
    expect(parseCampusCount([{ bucket: "lots" }])).toBeNull();
    expect(parseCampusCount([{ bucket: "number", people: "37" }])).toBeNull();
    expect(parseCampusCount([{ bucket: "number", people: 7.5 }])).toBeNull();
    expect(parseCampusCount([{ bucket: "number" }])).toBeNull();
  });
});

describe("campusCountText", () => {
  it("says nobody, a few, or the number", () => {
    expect(campusCountText({ kind: "none" })).toEqual({ amount: null, line: "Nobody on campus yet" });
    expect(campusCountText({ kind: "few" })).toEqual({ amount: "A few", line: "Uni Radar users at TUHH" });
    expect(campusCountText({ kind: "number", people: 37 })).toEqual({ amount: "37", line: "Uni Radar users at TUHH" });
  });

  it("reads as one sentence for screen readers", () => {
    expect(campusCountLabel({ kind: "number", people: 37 })).toBe("Campus right now: 37 Uni Radar users at TUHH");
    expect(campusCountLabel({ kind: "few" })).toBe("Campus right now: A few Uni Radar users at TUHH");
    expect(campusCountLabel({ kind: "none" })).toBe("Campus right now: Nobody on campus yet");
  });
});
