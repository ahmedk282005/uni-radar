import {
  applySyncResult,
  decideSync,
  emptyRecord,
  recordFor,
  REFRESH_AFTER_MS,
  withCampusStatus,
  type DetectionRecord,
} from "./sync-decision";

const NOW = new Date("2026-12-03T10:00:00Z");
const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();

function record(overrides: Partial<DetectionRecord>): DetectionRecord {
  return { ...emptyRecord("me"), ...overrides };
}

describe("decideSync", () => {
  it("does nothing before the circles have reported", () => {
    expect(decideSync(emptyRecord("me"), NOW)).toEqual({ kind: "none" });
  });

  it("saves a new campus status", () => {
    expect(decideSync(record({ campus: "at_uni" }), NOW)).toEqual({
      kind: "save",
      status: "at_uni",
    });
    expect(decideSync(record({ campus: "not_at_uni", saved: "at_uni" }), NOW)).toEqual({
      kind: "save",
      status: "not_at_uni",
    });
  });

  it("doesn't send a status the server already has", () => {
    expect(
      decideSync(record({ campus: "not_at_uni", saved: "not_at_uni", savedAt: ago(5 * REFRESH_AFTER_MS) }), NOW),
    ).toEqual({ kind: "none" });
    expect(decideSync(record({ campus: "at_uni", saved: "at_uni", savedAt: ago(60_000) }), NOW)).toEqual({
      kind: "none",
    });
  });

  it("refreshes 'at uni' after a fresh confirmation once the last save is old enough", () => {
    expect(
      decideSync(
        record({ campus: "at_uni", campusAt: ago(0), saved: "at_uni", savedAt: ago(REFRESH_AFTER_MS) }),
        NOW,
      ),
    ).toEqual({ kind: "refresh" });
  });

  it("never refreshes on an old report (a missed departure must not stay 'at uni')", () => {
    expect(
      decideSync(
        record({
          campus: "at_uni",
          campusAt: ago(3 * REFRESH_AFTER_MS),
          saved: "at_uni",
          savedAt: ago(2 * REFRESH_AFTER_MS),
        }),
        NOW,
      ),
    ).toEqual({ kind: "none" });
  });
});

describe("applySyncResult", () => {
  const pending = record({ campus: "not_at_uni", saved: "at_uni", savedAt: ago(10_000) });
  const save = { kind: "save", status: "not_at_uni" } as const;

  it("remembers a successful save", () => {
    expect(applySyncResult(pending, save, "ok", NOW)).toMatchObject({
      saved: "not_at_uni",
      savedAt: NOW.toISOString(),
    });
  });

  it("keeps a failed save pending, so the next run tries again", () => {
    const after = applySyncResult(pending, save, "failed", NOW);
    expect(after).toBe(pending);
    expect(decideSync(after, NOW)).toEqual(save);
  });

  it("treats ghost mode as done instead of retrying forever", () => {
    const after = applySyncResult(pending, save, "unchanged", NOW);
    expect(decideSync(after, NOW)).toEqual({ kind: "none" });
  });

  it("only moves the timestamp on a refresh", () => {
    const onCampus = record({
      campus: "at_uni",
      campusAt: ago(0),
      saved: "at_uni",
      savedAt: ago(2 * REFRESH_AFTER_MS),
    });
    const after = applySyncResult(onCampus, { kind: "refresh" }, "ok", NOW);
    expect(after).toMatchObject({ saved: "at_uni", savedAt: NOW.toISOString() });
    expect(decideSync(after, NOW)).toEqual({ kind: "none" });
  });
});

describe("withCampusStatus and recordFor", () => {
  it("records what the circles said without touching what was saved", () => {
    const after = withCampusStatus(record({ saved: "at_uni" }), "not_at_uni", NOW);
    expect(after).toMatchObject({ campus: "not_at_uni", campusAt: NOW.toISOString(), saved: "at_uni" });
  });

  it("ignores a record of another account", () => {
    const other = record({ userId: "someone-else", campus: "at_uni" });
    expect(recordFor(other, "me")).toEqual(emptyRecord("me"));
    expect(recordFor(other, "someone-else")).toBe(other);
    expect(recordFor(null, "me")).toEqual(emptyRecord("me"));
  });
});
