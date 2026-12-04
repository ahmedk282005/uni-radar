import { buildingOnServer, decideBuildingStep, MIN_CHECK_GAP_MS } from "./building-decision";
import type { BuildingRecord } from "./building-storage";

const NOW = new Date("2026-12-07T10:00:00Z");
const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();

const fresh: BuildingRecord = { userId: "u1", sent: null, sentAt: null, checkedAt: null };

function situation(overrides: Partial<Parameters<typeof decideBuildingStep>[0]> = {}) {
  return {
    isSharingOn: true,
    isGhostModeOn: false,
    campus: "at_uni" as const,
    saved: "at_uni" as const,
    savedAt: ago(60_000),
    record: fresh,
    now: NOW,
    ...overrides,
  };
}

describe("decideBuildingStep", () => {
  test("on campus with sharing on: take a reading", () => {
    expect(decideBuildingStep(situation()).kind).toBe("check");
  });

  test("ghost mode: nothing at all", () => {
    expect(decideBuildingStep(situation({ isGhostModeOn: true })).kind).toBe("none");
    expect(
      decideBuildingStep(situation({ isGhostModeOn: true, isSharingOn: false, record: { ...fresh, sent: "H" } })).kind,
    ).toBe("none");
  });

  test("no reading unless the circles say on campus and that was saved", () => {
    expect(decideBuildingStep(situation({ campus: "not_at_uni" })).kind).toBe("none");
    expect(decideBuildingStep(situation({ campus: null })).kind).toBe("none");
    expect(decideBuildingStep(situation({ saved: "not_at_uni" })).kind).toBe("none");
  });

  test("sharing off: removes a building friends still see, otherwise nothing", () => {
    expect(decideBuildingStep(situation({ isSharingOn: false })).kind).toBe("none");
    const sentH = { ...fresh, sent: "H", sentAt: ago(30_000), checkedAt: ago(30_000) };
    expect(decideBuildingStep(situation({ isSharingOn: false, record: sentH })).kind).toBe("clear");
  });

  test("waits a little between readings", () => {
    const justChecked = { ...fresh, sent: "H", sentAt: ago(30_000), checkedAt: ago(30_000) };
    expect(decideBuildingStep(situation({ record: justChecked })).kind).toBe("none");
    const checkedEarlier = { ...justChecked, checkedAt: ago(MIN_CHECK_GAP_MS) };
    expect(decideBuildingStep(situation({ record: checkedEarlier })).kind).toBe("check");
  });

  test("a status saved after the last reading means a new reading right away", () => {
    const justChecked = { ...fresh, sent: "H", sentAt: ago(30_000), checkedAt: ago(30_000) };
    expect(decideBuildingStep(situation({ record: justChecked, savedAt: ago(10_000) })).kind).toBe("check");
  });
});

describe("buildingOnServer", () => {
  test("what this phone sent last", () => {
    const record = { ...fresh, sent: "H", sentAt: ago(30_000) };
    expect(buildingOnServer({ record, savedAt: ago(60_000) })).toBe("H");
  });

  test("nothing after a newer status save (it removes the building)", () => {
    const record = { ...fresh, sent: "H", sentAt: ago(30_000) };
    expect(buildingOnServer({ record, savedAt: ago(10_000) })).toBeNull();
  });
});
