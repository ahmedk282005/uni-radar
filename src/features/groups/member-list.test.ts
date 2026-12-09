import type { Member } from "@/features/presence/types";

import { memberStatusText, orderGroupMembers } from "./member-list";

// A fixed "now" so results never depend on when the tests run. Months are 0-based: 11 = December.
const NOW = new Date(2026, 11, 4, 14, 0);

function hoursBefore(hours: number): Date {
  return new Date(NOW.getTime() - hours * 60 * 60 * 1000);
}

// Builds a valid Member; each test only spells out the fields it cares about.
function makeMember(overrides: Partial<Member>): Member {
  return {
    id: "1",
    displayName: "Lena",
    status: "not_at_uni",
    building: null,
    since: hoursBefore(1),
    updatedAt: hoursBefore(1),
    note: null,
    noteSetAt: null,
    freeUntil: null,
    ...overrides,
  };
}

describe("orderGroupMembers", () => {
  const lena = makeMember({ id: "lena", displayName: "Lena", status: "at_uni" });
  const anna = makeMember({ id: "anna", displayName: "Anna" });
  const jonas = makeMember({ id: "jonas", displayName: "Jonas", status: "hidden" });
  const me = makeMember({ id: "me", displayName: "Zoe" });

  test("puts you first, then everyone alphabetically", () => {
    const names = orderGroupMembers([lena, me, jonas, anna], "me").map((m) => m.displayName);
    expect(names).toEqual(["Zoe", "Anna", "Jonas", "Lena"]);
  });

  test("ignores status: being at uni doesn't move anyone up", () => {
    const names = orderGroupMembers([lena, anna], "me").map((m) => m.displayName);
    expect(names).toEqual(["Anna", "Lena"]);
  });

  test("is just alphabetical when you're not in the list", () => {
    const names = orderGroupMembers([lena, jonas, anna], null).map((m) => m.displayName);
    expect(names).toEqual(["Anna", "Jonas", "Lena"]);
  });

  test("leaves the input untouched", () => {
    const input = [lena, anna];
    orderGroupMembers(input, "me");
    expect(input.map((m) => m.displayName)).toEqual(["Lena", "Anna"]);
  });
});

describe("memberStatusText", () => {
  test("at uni: since when, with the building if there is one", () => {
    const since = new Date(2026, 11, 4, 9, 12);
    expect(memberStatusText(makeMember({ status: "at_uni", since }), NOW)).toBe("At uni since 09:12");
    expect(memberStatusText(makeMember({ status: "at_uni", since, building: "K" }), NOW)).toBe(
      "At uni since 09:12 · near building K",
    );
  });

  test("not at uni and ghost mode", () => {
    expect(memberStatusText(makeMember({ status: "not_at_uni" }), NOW)).toBe("Not at uni");
    expect(memberStatusText(makeMember({ status: "hidden", updatedAt: hoursBefore(30) }), NOW)).toBe("Hidden");
  });

  test("'at uni' not refreshed for over 12 h is 'No signal'", () => {
    expect(memberStatusText(makeMember({ status: "at_uni", updatedAt: hoursBefore(13) }), NOW)).toBe("No signal");
  });
});
