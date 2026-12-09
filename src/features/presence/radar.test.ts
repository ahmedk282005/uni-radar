import {
  addFriends,
  buildRadarView,
  everyoneHeadline,
  filterHeadline,
  groupFilters,
  idsNotInGroups,
  mainFilter,
  mergeMemberships,
  myRadarHint,
  myRadarLine,
  radarHeadline,
  validFilter,
  type MembershipRow,
  type RadarMember,
} from "./radar";
import type { Member } from "./types";

const NOW = new Date("2026-12-04T11:42:00Z");

function row(
  userId: string,
  groupId: number,
  name: string,
  status: "at_uni" | "not_at_uni" | "hidden",
  since = "2026-12-04T09:00:00Z",
  updated = since,
): MembershipRow {
  return {
    user_id: userId,
    group_id: groupId,
    profiles: {
      display_name: name,
      presence: { status, building: null, status_since: since, updated_at: updated },
    },
  };
}

const lern = { id: 1, name: "TUHH Lerngruppe", inviteCode: "AAAAAA" };
const mathe = { id: 2, name: "Mathe II", inviteCode: "BBBBBB" };

const rows = [
  row("me", 1, "Ahmed", "at_uni"),
  row("me", 2, "Ahmed", "at_uni"),
  row("lena", 1, "Lena", "at_uni", "2026-12-04T08:40:00Z"),
  row("mia", 1, "Mia", "at_uni", "2026-12-04T10:31:00Z"),
  row("mia", 2, "Mia", "at_uni", "2026-12-04T10:31:00Z"),
  row("ali", 2, "Ali", "at_uni", "2026-12-04T09:50:00Z"),
  row("tom", 1, "Tom", "not_at_uni"),
  row("emma", 2, "Emma", "hidden"),
  // At uni, but not refreshed for over 12 hours: shown as unknown, so not here.
  row("finn", 2, "Finn", "at_uni", "2026-12-03T08:00:00Z"),
];

describe("mergeMemberships", () => {
  it("lists each person once with all their groups", () => {
    const members = mergeMemberships(rows);
    expect(members.map((m) => m.id)).toEqual(["me", "lena", "mia", "ali", "tom", "emma", "finn"]);
    expect(members.find((m) => m.id === "mia")?.groupIds).toEqual([1, 2]);
  });

  it("skips rows without a visible profile", () => {
    expect(mergeMemberships([{ user_id: "x", group_id: 1, profiles: null }])).toEqual([]);
  });
});

describe("buildRadarView", () => {
  const members = mergeMemberships(rows);

  it("counts friends at uni once, overall and per group, without you", () => {
    const view = buildRadarView(members, [lern, mathe], "everyone", "me", NOW);
    expect(view.hereCount.all).toBe(3);
    expect(view.hereCount.byGroup.get(1)).toBe(2);
    expect(view.hereCount.byGroup.get(2)).toBe(2);
    expect(view.me?.displayName).toBe("Ahmed");
  });

  it("shows only friends at uni, the latest arrival first", () => {
    const view = buildRadarView(members, [lern, mathe], "everyone", "me", NOW);
    // Tom (not at uni), Emma (ghost mode) and Finn (no signal for 12 h) aren't on the radar.
    expect(view.here.map((m) => m.displayName)).toEqual(["Mia", "Ali", "Lena"]);
  });

  it("shows only one group's people when filtered", () => {
    const view = buildRadarView(members, [lern, mathe], 2, "me", NOW);
    expect(view.here.map((m) => m.displayName)).toEqual(["Mia", "Ali"]);
    // The counts on the chips don't change with the filter.
    expect(view.hereCount.all).toBe(3);
  });
});

// Friends (#98): Mia shares a group with you and is a friend too; Jonas and Sara share no group.
function person(id: string, name: string, status: "at_uni" | "not_at_uni" | "hidden", since: string): Member {
  return {
    id,
    displayName: name,
    status,
    building: null,
    since: new Date(since),
    updatedAt: new Date(since),
    note: null,
    noteSetAt: null,
    freeUntil: null,
  };
}

const friendIds = new Set(["mia", "jonas", "sara"]);
const jonas = person("jonas", "Jonas", "at_uni", "2026-12-04T11:20:00Z");
const sara = person("sara", "Sara", "not_at_uni", "2026-12-04T07:00:00Z");

describe("addFriends", () => {
  const fromGroups = mergeMemberships(rows);

  it("marks friends from your groups and adds the others once", () => {
    const members = addFriends(fromGroups, friendIds, [jonas, sara]);
    expect(members.map((m) => m.id)).toEqual(["me", "lena", "mia", "ali", "tom", "emma", "finn", "jonas", "sara"]);
    expect(members.find((m) => m.id === "mia")).toMatchObject({ isFriend: true, groupIds: [1, 2] });
    expect(members.find((m) => m.id === "jonas")).toMatchObject({ isFriend: true, groupIds: [] });
    expect(members.find((m) => m.id === "lena")?.isFriend).toBe(false);
    expect(members.find((m) => m.id === "me")?.isFriend).toBe(false);
  });

  it("doesn't add someone twice who also came from a group", () => {
    const mia = person("mia", "Mia", "at_uni", "2026-12-04T10:31:00Z");
    const members = addFriends(fromGroups, friendIds, [mia, jonas]);
    expect(members.filter((m) => m.id === "mia")).toHaveLength(1);
  });

  it("brings you in when you're in no group, without making you your own friend", () => {
    const me = person("me", "Ahmed", "at_uni", "2026-12-04T09:00:00Z");
    const members = addFriends([], friendIds, [me, jonas]);
    expect(members.map((m) => [m.id, m.isFriend])).toEqual([
      ["me", false],
      ["jonas", true],
    ]);
  });
});

describe("idsNotInGroups", () => {
  const fromGroups = mergeMemberships(rows);

  it("asks only for friends no group brought in", () => {
    expect(idsNotInGroups(fromGroups, friendIds, "me")).toEqual(["jonas", "sara"]);
  });

  it("asks for you too when you're in no group", () => {
    expect(idsNotInGroups([], friendIds, "me")).toEqual(["me", "mia", "jonas", "sara"]);
    expect(idsNotInGroups([], new Set(), "me")).toEqual(["me"]);
  });
});

describe("buildRadarView with friends", () => {
  const members = addFriends(mergeMemberships(rows), friendIds, [jonas, sara]);

  it("counts a friend who is also in your groups once", () => {
    const view = buildRadarView(members, [lern, mathe], "everyone", "me", NOW);
    // Mia, Ali, Lena from the groups (Mia is a friend too), plus Jonas.
    expect(view.hereCount.all).toBe(4);
    expect(view.hereCount.friends).toBe(2);
    expect(view.here.map((m) => m.displayName)).toEqual(["Jonas", "Mia", "Ali", "Lena"]);
  });

  it("shows only friends at uni on the Friends chip", () => {
    const view = buildRadarView(members, [lern, mathe], "friends", "me", NOW);
    expect(view.here.map((m) => m.displayName)).toEqual(["Jonas", "Mia"]);
  });

  it("shows everyone from your groups on My groups, friends without a shared group left out (#126)", () => {
    const view = buildRadarView(members, [lern, mathe], "groups", "me", NOW);
    expect(view.here.map((m) => m.displayName)).toEqual(["Mia", "Ali", "Lena"]);
    expect(view.hereCount.groups).toBe(3);
  });

  it("keeps friends without a shared group off a group's chip", () => {
    const view = buildRadarView(members, [lern, mathe], 1, "me", NOW);
    expect(view.here.map((m) => m.displayName)).toEqual(["Mia", "Lena"]);
    expect(view.hereCount.byGroup.get(1)).toBe(2);
  });

  it("works with friends and no group at all", () => {
    const me = person("me", "Ahmed", "not_at_uni", "2026-12-04T07:00:00Z");
    const view = buildRadarView(addFriends([], friendIds, [me, jonas]), [], "everyone", "me", NOW);
    expect(view.me?.displayName).toBe("Ahmed");
    expect(view.here.map((m) => m.displayName)).toEqual(["Jonas"]);
    expect(view.hereCount).toEqual({ all: 1, friends: 1, groups: 0, byGroup: new Map() });
  });
});

describe("mainFilter", () => {
  it("counts one group as My groups", () => {
    expect(mainFilter("everyone")).toBe("everyone");
    expect(mainFilter("friends")).toBe("friends");
    expect(mainFilter("groups")).toBe("groups");
    expect(mainFilter(2)).toBe("groups");
  });
});

describe("groupFilters", () => {
  it("offers All groups and each group under My groups, with two or more groups", () => {
    expect(groupFilters("groups", [lern, mathe])).toEqual(["groups", 1, 2]);
    expect(groupFilters(2, [lern, mathe])).toEqual(["groups", 1, 2]);
  });

  it("has no second row elsewhere or with one group", () => {
    expect(groupFilters("everyone", [lern, mathe])).toEqual([]);
    expect(groupFilters("friends", [lern, mathe])).toEqual([]);
    expect(groupFilters("groups", [lern])).toEqual([]);
  });
});

describe("filterHeadline", () => {
  it("counts people you don't know only on Everyone", () => {
    expect(filterHeadline("everyone", 3, 28)).toBe("31 people at uni");
    expect(filterHeadline("friends", 2, 28)).toBe("2 friends at uni");
    expect(filterHeadline("groups", 0, 28)).toBe("Nobody at uni yet");
    expect(filterHeadline(1, 2, 28)).toBe("2 at uni");
  });
});

describe("radarHeadline", () => {
  it("leads with the answer", () => {
    expect(radarHeadline(0)).toBe("Nobody at uni yet");
    expect(radarHeadline(1)).toBe("1 friend at uni");
    expect(radarHeadline(4)).toBe("4 friends at uni");
  });
});

describe("everyoneHeadline", () => {
  it("counts the people you know and the ones you don't together", () => {
    expect(everyoneHeadline(3, 28)).toBe("31 people at uni");
    expect(everyoneHeadline(0, 1)).toBe("1 person at uni");
    expect(everyoneHeadline(0, 2)).toBe("2 people at uni");
  });

  it("is the usual headline when only people you know are there", () => {
    expect(everyoneHeadline(0, 0)).toBe("Nobody at uni yet");
    expect(everyoneHeadline(2, 0)).toBe("2 friends at uni");
  });
});

describe("validFilter", () => {
  it("falls back to all your groups after leaving the filtered group", () => {
    expect(validFilter(2, [lern, mathe])).toBe(2);
    expect(validFilter(2, [lern])).toBe("groups");
    expect(validFilter("groups", [lern])).toBe("groups");
  });

  it("keeps My groups once you're in no group (the chip says how to join one)", () => {
    expect(validFilter("groups", [])).toBe("groups");
    expect(validFilter(2, [])).toBe("groups");
  });

  it("keeps Everyone and Friends, even with no friends (the chip says how to add one)", () => {
    expect(validFilter("everyone", [])).toBe("everyone");
    expect(validFilter("friends", [])).toBe("friends");
  });
});

describe("myRadarLine", () => {
  const me: RadarMember = {
    id: "me",
    displayName: "Ahmed",
    status: "at_uni",
    building: null,
    // The clock time depends on the test machine's time zone, so the test checks the shape.
    since: new Date("2026-12-04T09:12:00Z"),
    updatedAt: new Date("2026-12-04T11:00:00Z"),
    note: null,
    noteSetAt: null,
    freeUntil: null,
    groupIds: [1],
    isFriend: false,
  };

  it("says you're at uni, and where if you share it, without the time (#127)", () => {
    expect(myRadarLine(me, NOW)).toBe("You: at uni");
    expect(myRadarLine({ ...me, building: "I" }, NOW)).toBe("You: at uni · Mensa (I)");
  });

  it("shows your note instead, if you set one today", () => {
    expect(myRadarLine({ ...me, note: "library, 2nd floor", noteSetAt: NOW }, NOW)).toBe("You: “library, 2nd floor”");
  });

  it("says you're free first, even with a note (#221)", () => {
    const freeUntil = new Date(NOW.getTime() + 30 * 60 * 1000);
    expect(myRadarLine({ ...me, freeUntil, note: "library", noteSetAt: NOW }, NOW)).toMatch(/^You: free till \d\d:\d\d$/);
    expect(myRadarLine({ ...me, freeUntil: new Date(NOW.getTime() - 60 * 1000) }, NOW)).toBe("You: at uni");
  });

  it("covers the other states", () => {
    expect(myRadarLine({ ...me, status: "not_at_uni" }, NOW)).toBe("You: not at uni");
    expect(myRadarLine({ ...me, status: "hidden" }, NOW)).toBe("Ghost mode: nobody sees you");
    expect(myRadarLine({ ...me, updatedAt: new Date("2026-12-03T20:00:00Z") }, NOW)).toBe("You: no update for 12 hours");
  });

  it("invites a note while you're at uni without one", () => {
    expect(myRadarHint(me, NOW)).toBe("tap to add a note");
    expect(myRadarHint({ ...me, note: "library", noteSetAt: NOW }, NOW)).toBe("tap your circle to change");
    expect(myRadarHint({ ...me, status: "not_at_uni" }, NOW)).toBe("tap your circle to change");
    expect(myRadarHint({ ...me, status: "hidden" }, NOW)).toBe("tap your circle to change");
  });
});
