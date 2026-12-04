import { isPlanCurrent, myAnswer, planSummary, planTimeLabel, sortPlans, startTime } from "./plan-display";
import type { Plan } from "./types";

const NOW = new Date(2026, 11, 4, 11, 40);

function minutesFromNow(minutes: number): Date {
  return startTime(NOW, minutes);
}

function makePlan(overrides: Partial<Plan>): Plan {
  return {
    id: 1,
    groupId: 1,
    createdBy: "lena",
    title: "Mensa",
    startsAt: minutesFromNow(20),
    answers: [{ userId: "lena", answer: "in" }],
    ...overrides,
  };
}

const names = new Map([
  ["lena", "Lena"],
  ["jonas", "Jonas"],
  ["mia", "Mia"],
]);

describe("planTimeLabel", () => {
  test("says now, minutes, or a time", () => {
    expect(planTimeLabel(NOW, NOW)).toBe("Now");
    expect(planTimeLabel(minutesFromNow(20), NOW)).toBe("In 20 min");
    expect(planTimeLabel(minutesFromNow(80), NOW)).toBe("At 13:00");
    expect(planTimeLabel(minutesFromNow(-10), NOW)).toBe("Started 10 min ago");
  });
});

describe("isPlanCurrent", () => {
  test("is gone one hour after its time", () => {
    expect(isPlanCurrent(makePlan({ startsAt: minutesFromNow(-59) }), NOW)).toBe(true);
    expect(isPlanCurrent(makePlan({ startsAt: minutesFromNow(-60) }), NOW)).toBe(false);
  });
});

describe("planSummary", () => {
  test("names who asked", () => {
    expect(planSummary(makePlan({}), names, "me")).toBe("Lena asked");
    expect(planSummary(makePlan({ createdBy: "me", answers: [] }), names, "me")).toBe("You asked");
  });

  test("lists who is in, with you last", () => {
    const plan = makePlan({
      answers: [
        { userId: "lena", answer: "in" },
        { userId: "me", answer: "in" },
        { userId: "jonas", answer: "in" },
        { userId: "mia", answer: "out" },
      ],
    });
    expect(planSummary(plan, names, "me")).toBe("Lena asked · Jonas and you are in");
  });

  test("uses 'is' for one friend and skips people without a name", () => {
    const plan = makePlan({
      answers: [
        { userId: "jonas", answer: "in" },
        { userId: "left-the-group", answer: "in" },
      ],
    });
    expect(planSummary(plan, names, "me")).toBe("Lena asked · Jonas is in");
  });
});

describe("myAnswer and sortPlans", () => {
  test("finds your answer", () => {
    expect(myAnswer(makePlan({ answers: [{ userId: "me", answer: "out" }] }), "me")).toBe("out");
    expect(myAnswer(makePlan({}), "me")).toBeNull();
  });

  test("puts the soonest plan first", () => {
    const later = makePlan({ id: 2, startsAt: minutesFromNow(50) });
    const sooner = makePlan({ id: 3, startsAt: minutesFromNow(5) });
    expect(sortPlans([later, sooner]).map((p) => p.id)).toEqual([3, 2]);
  });
});
