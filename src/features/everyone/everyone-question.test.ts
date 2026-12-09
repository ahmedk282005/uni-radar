import { parseAnswered, shouldAskEveryoneQuestion, withAnswered } from "./everyone-question";

describe("parseAnswered", () => {
  it("reads a stored list of user ids", () => {
    expect(parseAnswered('["a","b"]')).toEqual(["a", "b"]);
  });

  it("treats nothing stored or anything unreadable as nobody answered", () => {
    expect(parseAnswered(null)).toEqual([]);
    expect(parseAnswered("not json")).toEqual([]);
    expect(parseAnswered('{"a":1}')).toEqual([]);
  });

  it("drops entries that aren't user ids", () => {
    expect(parseAnswered('["a",1,null,"b"]')).toEqual(["a", "b"]);
  });
});

describe("withAnswered", () => {
  it("adds a user once", () => {
    expect(withAnswered(["a"], "b")).toEqual(["a", "b"]);
    expect(withAnswered(["a", "b"], "b")).toEqual(["a", "b"]);
  });
});

describe("shouldAskEveryoneQuestion", () => {
  it("asks someone who is in Everyone by default and hasn't answered", () => {
    expect(shouldAskEveryoneQuestion({ answered: [], userId: "me", isInEveryone: true })).toBe(true);
  });

  it("never asks twice on the same phone", () => {
    expect(shouldAskEveryoneQuestion({ answered: ["me"], userId: "me", isInEveryone: true })).toBe(false);
  });

  it("doesn't ask someone who already turned Everyone off", () => {
    expect(shouldAskEveryoneQuestion({ answered: [], userId: "me", isInEveryone: false })).toBe(false);
  });

  it("still asks a second account on the same phone", () => {
    expect(shouldAskEveryoneQuestion({ answered: ["someone-else"], userId: "me", isInEveryone: true })).toBe(true);
  });
});
