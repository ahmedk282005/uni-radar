import { campusCountLabel, campusCountText, parseCampusCount } from "./campus-count";

describe("parseCampusCount", () => {
  it("reads the number the database sends, small ones too", () => {
    expect(parseCampusCount(0)).toBe(0);
    expect(parseCampusCount(1)).toBe(1);
    expect(parseCampusCount(37)).toBe(37);
  });

  it("gives null for anything it doesn't understand", () => {
    expect(parseCampusCount(null)).toBeNull();
    expect(parseCampusCount("37")).toBeNull();
    expect(parseCampusCount(-1)).toBeNull();
    expect(parseCampusCount(7.5)).toBeNull();
    expect(parseCampusCount([{ bucket: "few", people: null }])).toBeNull();
  });
});

describe("campusCountText", () => {
  it("says nobody, or the exact number", () => {
    expect(campusCountText(0)).toEqual({ amount: null, line: "Nobody on campus yet" });
    expect(campusCountText(1)).toEqual({ amount: "1", line: "Campus Radar user at TUHH" });
    expect(campusCountText(37)).toEqual({ amount: "37", line: "Campus Radar users at TUHH" });
  });

  it("reads as one sentence for screen readers", () => {
    expect(campusCountLabel(37)).toBe("Campus right now: 37 Campus Radar users at TUHH");
    expect(campusCountLabel(1)).toBe("Campus right now: 1 Campus Radar user at TUHH");
    expect(campusCountLabel(0)).toBe("Campus right now: Nobody on campus yet");
  });
});
