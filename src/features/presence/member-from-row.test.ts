import { memberFromRow, parseTimestamp, type MemberQueryRow } from "./member-from-row";

describe("parseTimestamp", () => {
  test("reads Postgres timestamps with microseconds", () => {
    const date = parseTimestamp("2026-10-24T09:12:34.123456+00:00");
    expect(date.toISOString()).toBe("2026-10-24T09:12:34.123Z");
  });

  test("reads timestamps without fractional seconds", () => {
    expect(parseTimestamp("2026-10-24T09:12:34+00:00").toISOString()).toBe(
      "2026-10-24T09:12:34.000Z",
    );
  });

  test("respects the time zone offset", () => {
    expect(parseTimestamp("2026-10-24T11:12:34.5+02:00").toISOString()).toBe(
      "2026-10-24T09:12:34.500Z",
    );
  });
});

describe("memberFromRow", () => {
  const row: MemberQueryRow = {
    user_id: "u1",
    profiles: {
      display_name: "Lena",
      presence: {
        status: "at_uni",
        building: "H",
        status_since: "2026-10-24T09:12:00.000000+00:00",
        updated_at: "2026-10-24T10:30:00.000000+00:00",
      },
    },
  };

  test("turns database names into app names", () => {
    expect(memberFromRow(row)).toEqual({
      id: "u1",
      displayName: "Lena",
      status: "at_uni",
      building: "H",
      since: new Date("2026-10-24T09:12:00.000Z"),
      updatedAt: new Date("2026-10-24T10:30:00.000Z"),
      note: null,
      noteSetAt: null,
      freeUntil: null,
    });
  });

  test("reads the note and its time", () => {
    const withNote: MemberQueryRow = {
      user_id: "u3",
      profiles: {
        display_name: "Mia",
        presence: {
          status: "at_uni",
          building: null,
          status_since: "2026-10-24T09:12:00+00:00",
          updated_at: "2026-10-24T09:12:00+00:00",
          note: "library till 3",
          note_set_at: "2026-10-24T09:30:00.123456+00:00",
          free_until: "2026-10-24T10:00:00.5+00:00",
        },
      },
    };
    const member = memberFromRow(withNote);
    expect(member?.note).toBe("library till 3");
    expect(member?.noteSetAt?.toISOString()).toBe("2026-10-24T09:30:00.123Z");
    expect(member?.freeUntil?.toISOString()).toBe("2026-10-24T10:00:00.500Z");
  });

  test("keeps a missing building as null", () => {
    const notAtUni: MemberQueryRow = {
      user_id: "u2",
      profiles: {
        display_name: "Felix",
        presence: {
          status: "not_at_uni",
          building: null,
          status_since: "2026-10-24T09:12:00+00:00",
          updated_at: "2026-10-24T09:12:00+00:00",
        },
      },
    };
    expect(memberFromRow(notAtUni)?.building).toBeNull();
  });

  test("shows someone without a presence row as 'not at uni' instead of failing", () => {
    const member = memberFromRow({ user_id: "u3", profiles: { display_name: "Mira", presence: null } });
    expect(member?.status).toBe("not_at_uni");
    expect(member?.building).toBeNull();
  });

  test("skips a row whose profile isn't visible", () => {
    expect(memberFromRow({ user_id: "u4", profiles: null })).toBeNull();
  });
});
