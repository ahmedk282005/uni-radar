import { afterDismissal, MAX_DISMISSALS, PROMPT_GAP_MS, shouldShowBuildingPrompt, type PromptRecord } from "./building-prompt";

const NOW = new Date("2026-12-09T10:00:00Z");
const fresh: PromptRecord = { userId: "u1", dismissals: 0, lastDismissedAt: null };

function situation(overrides: Partial<Parameters<typeof shouldShowBuildingPrompt>[0]> = {}) {
  return { isSharingOn: false, isGhostModeOn: false, detection: "on" as const, record: fresh, now: NOW, ...overrides };
}

describe("shouldShowBuildingPrompt", () => {
  test("never asked, sharing off, detection on: ask", () => {
    expect(shouldShowBuildingPrompt(situation())).toBe(true);
  });

  test("already sharing: nothing to ask", () => {
    expect(shouldShowBuildingPrompt(situation({ isSharingOn: true }))).toBe(false);
  });

  test("ghost mode: no nudge to share anything", () => {
    expect(shouldShowBuildingPrompt(situation({ isGhostModeOn: true }))).toBe(false);
  });

  test("without automatic detection the building can't work: no nudge", () => {
    for (const detection of ["off", "needs-permission", "location-off", null] as const) {
      expect(shouldShowBuildingPrompt(situation({ detection }))).toBe(false);
    }
  });

  test("after 'Not now' it stays away for two weeks, then comes back", () => {
    const dismissed = afterDismissal(fresh, NOW);
    const later = (ms: number) => new Date(NOW.getTime() + ms);
    expect(shouldShowBuildingPrompt(situation({ record: dismissed, now: later(PROMPT_GAP_MS - 1000) }))).toBe(false);
    expect(shouldShowBuildingPrompt(situation({ record: dismissed, now: later(PROMPT_GAP_MS) }))).toBe(true);
  });

  test("after the third 'Not now' it never comes back", () => {
    let record = fresh;
    for (let i = 0; i < MAX_DISMISSALS; i++) {
      record = afterDismissal(record, NOW);
    }
    const muchLater = new Date(NOW.getTime() + 10 * PROMPT_GAP_MS);
    expect(shouldShowBuildingPrompt(situation({ record, now: muchLater }))).toBe(false);
  });
});

describe("afterDismissal", () => {
  test("counts and stamps the time without touching the old record", () => {
    const next = afterDismissal(fresh, NOW);
    expect(next).toEqual({ userId: "u1", dismissals: 1, lastDismissedAt: NOW.toISOString() });
    expect(fresh.dismissals).toBe(0);
  });
});
