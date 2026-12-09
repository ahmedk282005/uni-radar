import type { Plan } from "@/features/plans/types";

import {
  afterNudgeDismissal,
  emptyRecord,
  MAX_NUDGE_DISMISSALS,
  NUDGE_GAP_MS,
  openPlansWithoutYou,
  shouldShowMissed,
} from "./missed-nudge";

const NOW = new Date("2026-12-09T10:00:00Z");
const fresh = emptyRecord("me");

describe("shouldShowMissed", () => {
  test("nothing missed: nothing to say", () => {
    expect(shouldShowMissed({ pings: 0, plans: 0 }, fresh, NOW)).toBe(false);
  });

  test("a missed ping or an open plan is enough", () => {
    expect(shouldShowMissed({ pings: 1, plans: 0 }, fresh, NOW)).toBe(true);
    expect(shouldShowMissed({ pings: 0, plans: 2 }, fresh, NOW)).toBe(true);
  });

  test("after 'Not now' it is quiet for two weeks even with more misses", () => {
    const dismissed = afterNudgeDismissal(fresh, { pings: 1, plans: 0 }, NOW);
    expect(shouldShowMissed({ pings: 5, plans: 0 }, dismissed, new Date(NOW.getTime() + NUDGE_GAP_MS - 1000))).toBe(false);
  });

  test("after two weeks it comes back only for something new", () => {
    const dismissed = afterNudgeDismissal(fresh, { pings: 2, plans: 1 }, NOW);
    const later = new Date(NOW.getTime() + NUDGE_GAP_MS);
    expect(shouldShowMissed({ pings: 2, plans: 1 }, dismissed, later)).toBe(false);
    expect(shouldShowMissed({ pings: 2, plans: 2 }, dismissed, later)).toBe(true);
  });

  test("after the third 'Not now' never again", () => {
    let record = fresh;
    for (let i = 0; i < MAX_NUDGE_DISMISSALS; i += 1) {
      record = afterNudgeDismissal(record, { pings: i + 1, plans: 0 }, NOW);
    }
    expect(record.dismissals).toBe(MAX_NUDGE_DISMISSALS);
    expect(shouldShowMissed({ pings: 99, plans: 9 }, record, new Date(NOW.getTime() + 10 * NUDGE_GAP_MS))).toBe(false);
  });
});

function plan(overrides: Partial<Plan>): Plan {
  return {
    id: 1,
    groupId: 1,
    createdBy: "friend",
    title: "Mensa",
    startsAt: new Date("2026-12-09T11:30:00Z"),
    answers: [],
    ...overrides,
  };
}

describe("openPlansWithoutYou", () => {
  test("counts upcoming plans of others that you haven't answered", () => {
    expect(openPlansWithoutYou([plan({}), plan({ id: 2 })], "me", NOW)).toBe(2);
  });

  test("not your own plans, answered ones or plans that already started", () => {
    const plans = [
      plan({ id: 1, createdBy: "me" }),
      plan({ id: 2, answers: [{ userId: "me", answer: "out" }] }),
      plan({ id: 3, startsAt: new Date("2026-12-09T09:00:00Z") }),
      plan({ id: 4, answers: [{ userId: "friend", answer: "in" }] }),
    ];
    expect(openPlansWithoutYou(plans, "me", NOW)).toBe(1);
  });
});
