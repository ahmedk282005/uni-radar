import { strings } from "@/lib/i18n/strings";
import { formatTime } from "@/lib/time";

import { planStrings } from "./strings";
import type { Plan, PlanAnswer } from "./types";

const MINUTE_MS = 60 * 1000;

// A plan is gone one hour after its time (the server deletes it soon after; this keeps the
// screen right in between).
export const PLAN_VISIBLE_AFTER_START_MS = 60 * MINUTE_MS;

export function isPlanCurrent(plan: Pick<Plan, "startsAt">, now: Date): boolean {
  return plan.startsAt.getTime() > now.getTime() - PLAN_VISIBLE_AFTER_START_MS;
}

// "Now", "In 20 min", "At 14:30", "Started 10 min ago".
export function planTimeLabel(startsAt: Date, now: Date): string {
  const s = strings(planStrings);
  const minutes = Math.round((startsAt.getTime() - now.getTime()) / MINUTE_MS);
  if (minutes <= 0 && minutes > -2) {
    return s.now;
  }
  if (minutes < 0) {
    return s.startedAgo(-minutes);
  }
  if (minutes < 60) {
    return s.inMinutes(minutes);
  }
  return s.atTime(formatTime(startsAt));
}

// The quick choices when posting: now, or soon. Plans are for spontaneous meetups, not a
// calendar. Their labels come from planStrings.startOption.
export const START_OPTIONS = [0, 15, 30, 60] as const;

export function startTime(now: Date, minutesFromNow: number): Date {
  return new Date(now.getTime() + minutesFromNow * MINUTE_MS);
}

// One-tap ideas for a plan's title, in the app's language.
export function planIdeas(): string[] {
  const s = strings(planStrings);
  return [s.idea1, s.idea2, s.idea3, s.idea4];
}

export function myAnswer(plan: Plan, myId: string | null): PlanAnswer | null {
  return plan.answers.find((a) => a.userId === myId)?.answer ?? null;
}

// "Lena asked · Jonas and you are in". Names come from the radar's list of friends; someone
// who has left the group since (no name any more) isn't mentioned.
export function planSummary(plan: Plan, names: Map<string, string>, myId: string | null): string {
  const s = strings(planStrings);
  const creator = plan.createdBy === myId ? s.youAsked : s.someoneAsked(names.get(plan.createdBy) ?? s.someone);

  const inAnswers = plan.answers.filter((a) => a.answer === "in" && a.userId !== plan.createdBy);
  const includesYou = inAnswers.some((a) => a.userId === myId);
  const others = inAnswers
    .filter((a) => a.userId !== myId)
    .map((a) => names.get(a.userId))
    .filter((name): name is string => name !== undefined);
  // "you" last reads naturally: "Jonas, Mia and you".
  const going = includesYou ? [...others, s.you] : others;

  if (going.length === 0) {
    return creator;
  }
  const list = going.length === 1 ? going[0] : `${going.slice(0, -1).join(", ")} ${s.and} ${going[going.length - 1]}`;
  return `${creator} · ${s.areIn(list, going.length, includesYou)}`;
}

// Soonest first: the next thing to go to is on top.
export function sortPlans(plans: Plan[]): Plan[] {
  return [...plans].sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
}
