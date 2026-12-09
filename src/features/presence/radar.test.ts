import {
  buildRadarView,
  mergeMemberships,
  myRadarHint,
  myRadarLine,
  radarHeadline,
  validFilter,
  type MembershipRow,
  type RadarMember,
} from "./radar";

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
    const view = buildRadarView(members, [lern, mathe], "all", "me", NOW);
    expect(view.hereCount.all).toBe(3);
    expect(view.hereCount.byGroup.get(1)).toBe(2);
    expect(view.hereCount.byGroup.get(2)).toBe(2);
    expect(view.me?.displayName).toBe("Ahmed");
  });

  it("shows only friends at uni, the latest arrival first", () => {
    const view = buildRadarView(members, [lern, mathe], "all", "me", NOW);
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

describe("radarHeadline", () => {
  it("leads with the answer", () => {
    expect(radarHeadline(0)).toBe("Nobody at uni yet");
    expect(radarHeadline(1)).toBe("1 friend at uni");
    expect(radarHeadline(4)).toBe("4 friends at uni");
  });
});

describe("validFilter", () => {
  it("falls back to everyone after leaving the filtered group", () => {
    expect(validFilter(2, [lern, mathe])).toBe(2);
    expect(validFilter(2, [lern])).toBe("all");
    expect(validFilter("all", [])).toBe("all");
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
    groupIds: [1],
  };

  it("says you're at uni, and where if you share it, without the time (#127)", () => {
    expect(myRadarLine(me, NOW)).toBe("You: at uni");
    expect(myRadarLine({ ...me, building: "I" }, NOW)).toBe("You: at uni · Mensa (I)");
  });

  it("shows your note instead, if you set one today", () => {
    expect(myRadarLine({ ...me, note: "library, 2nd floor", noteSetAt: NOW }, NOW)).toBe("You: “library, 2nd floor”");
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
