import {
  dayText,
  friendRelation,
  hasSomeoneToSee,
  incomingRequests,
  namesList,
  outgoingRequests,
  withFriend,
  withoutRequest,
} from "./friend-list";
import type { Friend, FriendRequest } from "./types";

const lena: Friend = { id: "lena", displayName: "Lena", since: null };
const tom: Friend = { id: "tom", displayName: "tom", since: null };
const fromJonas: FriendRequest = {
  personId: "jonas",
  displayName: "Jonas",
  direction: "incoming",
  sentAt: new Date(2026, 11, 8, 10, 0),
};
const toMia: FriendRequest = {
  personId: "mia",
  displayName: "Mia",
  direction: "outgoing",
  sentAt: new Date(2026, 11, 8, 11, 0),
};

describe("hasSomeoneToSee", () => {
  it("lets in a group, a friend or a request either way", () => {
    expect(hasSomeoneToSee(1, [], [])).toBe(true);
    expect(hasSomeoneToSee(0, [lena], [])).toBe(true);
    expect(hasSomeoneToSee(0, [], [toMia])).toBe(true);
    expect(hasSomeoneToSee(0, [], [fromJonas])).toBe(true);
  });

  it("keeps someone with nobody at the start screen", () => {
    expect(hasSomeoneToSee(0, [], [])).toBe(false);
  });
});

describe("incomingRequests / outgoingRequests", () => {
  it("splits requests by direction, keeping their order", () => {
    expect(incomingRequests([toMia, fromJonas])).toEqual([fromJonas]);
    expect(outgoingRequests([toMia, fromJonas])).toEqual([toMia]);
  });
});

describe("namesList", () => {
  it("names up to two people, then counts the rest", () => {
    expect(namesList([])).toBe("");
    expect(namesList(["Lena"])).toBe("Lena");
    expect(namesList(["Lena", "Tom"])).toBe("Lena and Tom");
    expect(namesList(["Lena", "Tom", "Mia", "Paul"])).toBe("Lena, Tom and 2 more");
  });
});

describe("withoutRequest / withFriend", () => {
  it("removes an answered request", () => {
    expect(withoutRequest([fromJonas, toMia], "jonas")).toEqual([toMia]);
  });

  it("adds a friend once, alphabetically and ignoring case", () => {
    const jonas: Friend = { id: "jonas", displayName: "Jonas", since: null };
    expect(withFriend([lena, tom], jonas).map((f) => f.displayName)).toEqual(["Jonas", "Lena", "tom"]);
    expect(withFriend([lena], lena)).toEqual([lena]);
  });

  it("never changes the list it was given", () => {
    const friends = [tom, lena];
    withFriend(friends, { id: "a", displayName: "Anna", since: null });
    expect(friends).toEqual([tom, lena]);
  });
});

describe("dayText", () => {
  const now = new Date(2026, 11, 9, 9, 0);
  it("says today, or the day and month", () => {
    expect(dayText(new Date(2026, 11, 9, 0, 5), now)).toBe("today");
    expect(dayText(new Date(2026, 11, 8, 23, 50), now)).toBe("8.12.");
  });
});

describe("friendRelation", () => {
  it("says how you stand with someone", () => {
    expect(friendRelation("lena", [lena], [])).toBe("friend");
    expect(friendRelation("jonas", [lena], [fromJonas, toMia])).toBe("incoming");
    expect(friendRelation("mia", [lena], [fromJonas, toMia])).toBe("outgoing");
    expect(friendRelation("sara", [lena], [fromJonas, toMia])).toBe("none");
  });

  it("counts a friend before any leftover request", () => {
    expect(friendRelation("lena", [lena], [{ ...toMia, personId: "lena" }])).toBe("friend");
  });
});
