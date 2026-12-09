import type { RadarMember } from "@/features/presence/radar";

import { groupHereLabel, summarizeGroup } from "./group-summary";

const NOW = new Date("2026-12-04T12:00:00Z");

function member(id: string, name: string, groupIds: number[], atUni: boolean, sinceHour = 9): RadarMember {
  const since = new Date(`2026-12-04T${String(sinceHour).padStart(2, "0")}:00:00Z`);
  return {
    id,
    displayName: name,
    status: atUni ? "at_uni" : "not_at_uni",
    building: null,
    since,
    updatedAt: since,
    note: null,
    noteSetAt: null,
    freeUntil: null,
    groupIds,
    isFriend: false,
  };
}

describe("summarizeGroup", () => {
  const members = [
    member("me", "Me", [1, 2], true),
    member("a", "Anna", [1], false),
    member("b", "Ben", [1], true, 8),
    member("c", "Cem", [1, 2], true, 10),
    member("d", "Dana", [2], false),
  ];

  it("counts friends at uni in this group only, never yourself", () => {
    expect(summarizeGroup(members, 1, "me", NOW).hereCount).toBe(2);
    expect(summarizeGroup(members, 2, "me", NOW).hereCount).toBe(1);
  });

  it("shows friends at uni first (latest arrival first), then the rest, you last", () => {
    const faces = summarizeGroup(members, 1, "me", NOW).faces.map((m) => m.id);
    expect(faces).toEqual(["c", "b", "a", "me"]);
  });

  it("caps the faces and counts the rest", () => {
    const many = Array.from({ length: 7 }, (_, i) => member(`p${i}`, `P${i}`, [1], false));
    const summary = summarizeGroup(many, 1, "me", NOW);
    expect(summary.faces).toHaveLength(4);
    expect(summary.moreCount).toBe(3);
    expect(summary.memberCount).toBe(7);
  });

  it("does not count someone whose status is older than 12 hours", () => {
    const stale = [member("x", "Xena", [1], true, 0)];
    stale[0].updatedAt = new Date("2026-12-03T20:00:00Z");
    expect(summarizeGroup(stale, 1, "me", NOW).hereCount).toBe(0);
  });
});

describe("groupHereLabel", () => {
  it("nudges to invite when you're alone in the group", () => {
    expect(groupHereLabel({ faces: [], moreCount: 0, hereCount: 0, memberCount: 1 })).toMatch(/invite/);
  });

  it("says nobody, or how many are at uni", () => {
    expect(groupHereLabel({ faces: [], moreCount: 0, hereCount: 0, memberCount: 3 })).toBe("Nobody at uni right now");
    expect(groupHereLabel({ faces: [], moreCount: 0, hereCount: 2, memberCount: 3 })).toBe("2 at uni now");
  });
});
