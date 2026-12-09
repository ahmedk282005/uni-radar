import { mapTotalText, parseCampusCounts, peopleText, somewhereText } from "./campus-counts";

const IDS = ["A", "H", "I"];

describe("parseCampusCounts", () => {
  it("reads buildings and the people without one", () => {
    const counts = parseCampusCounts(
      [
        { building: "H", people: 2 },
        { building: "I", people: 1 },
        { building: null, people: 5 },
      ],
      IDS,
    );
    expect(counts?.total).toBe(8);
    expect(counts?.somewhere).toBe(5);
    expect([...(counts?.byBuilding ?? [])]).toEqual([
      ["H", 2],
      ["I", 1],
    ]);
  });

  it("counts a building it doesn't draw as somewhere on campus", () => {
    const counts = parseCampusCounts([{ building: "Z", people: 3 }], IDS);
    expect(counts).toMatchObject({ total: 3, somewhere: 3 });
    expect(counts?.byBuilding.size).toBe(0);
  });

  it("is zero for nobody", () => {
    expect(parseCampusCounts([], IDS)).toMatchObject({ total: 0, somewhere: 0 });
  });

  it("gives null for anything it doesn't understand", () => {
    expect(parseCampusCounts(null, IDS)).toBeNull();
    expect(parseCampusCounts(37, IDS)).toBeNull();
    expect(parseCampusCounts([{ building: "H", people: -1 }], IDS)).toBeNull();
    expect(parseCampusCounts([{ building: "H", people: 1.5 }], IDS)).toBeNull();
    expect(parseCampusCounts([{ building: 7, people: 1 }], IDS)).toBeNull();
    expect(parseCampusCounts([{ building: "H", name: "Lena" }], IDS)).toBeNull();
  });
});

describe("map texts", () => {
  it("says the exact number, also when it's small", () => {
    expect(mapTotalText(0)).toBe("Nobody at TUHH right now");
    expect(mapTotalText(1)).toBe("1 person at TUHH right now");
    expect(mapTotalText(37)).toBe("37 people at TUHH right now");
    expect(somewhereText(0)).toBeNull();
    expect(somewhereText(5)).toBe("5 somewhere on campus");
    expect(peopleText(0)).toBe("Nobody here right now");
    expect(peopleText(1)).toBe("1 person here right now");
    expect(peopleText(3)).toBe("3 people here right now");
  });
});
