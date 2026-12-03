import { pickSelectedGroup, replaceGroup } from "./selected-group";

const lab = { id: 1, name: "Lab", inviteCode: "AAAAAA" };
const sport = { id: 2, name: "Sport", inviteCode: "BBBBBB" };

describe("pickSelectedGroup", () => {
  it("keeps the group picked last time", () => {
    expect(pickSelectedGroup([lab, sport], 2)).toBe(sport);
  });

  it("falls back to the oldest group when the picked one was left", () => {
    expect(pickSelectedGroup([lab, sport], 99)).toBe(lab);
    expect(pickSelectedGroup([lab, sport], null)).toBe(lab);
  });

  it("is null without groups", () => {
    expect(pickSelectedGroup([], 1)).toBeNull();
  });
});

describe("replaceGroup", () => {
  it("swaps in the changed group and keeps the order", () => {
    const renamed = { ...lab, name: "Lab 2" };
    expect(replaceGroup([lab, sport], renamed)).toEqual([renamed, sport]);
  });
});
