import { replaceGroup } from "./group-list";

const lab = { id: 1, name: "Lab", inviteCode: "AAAAAA" };
const sport = { id: 2, name: "Sport", inviteCode: "BBBBBB" };

describe("replaceGroup", () => {
  it("swaps in the changed group and keeps the order", () => {
    const renamed = { ...lab, name: "Lab 2" };
    expect(replaceGroup([lab, sport], renamed)).toEqual([renamed, sport]);
  });
});
