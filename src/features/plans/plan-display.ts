import { formatTime } from "@/lib/time";

import type { Plan, PlanAnswer } from "./types";

const MINUTE_MS = 60 * 1000;

// A plan is gone one hour after its time (the server deletes it soon after; this keeps the
// screen right in between).
export const PLAN_VISIBLE_AFTER_START_MS = 60 * MINUTE_MS;

export function isPlanCurrent(plan: Plan, now: Date): boolean {
  return plan.startsAt.getTime() > now.getTime() - PLAN_VISIBLE_AFTER_START_MS;
}

// "Now", "In 20 min", "At 14:30", "Started 10 min ago".
export function planTimeLabel(startsAt: Date, now: Date): string {
  const minutes = Math.round((startsAt.getTime() - now.getTime()) / MINUTE_MS);
  if (minutes <= 0 && minutes > -2) {
    return "Now";
  }
  if (minutes < 0) {
    return `Started ${-minutes} min ago`;
  }
  if (minutes < 60) {
    return `In ${minutes} min`;
  }
  return `At ${formatTime(startsAt)}`;
}

// The quick choices when posting: now, or soon. Plans are for spontaneous meetups, not a
// calendar.
export const START_OPTIONS = [
  { label: "Now", minutes: 0 },
  { label: "In 15 min", minutes: 15 },
  { label: "In 30 min", minutes: 30 },
  { label: "In 1 hour", minutes: 60 },
] as const;

export function startTime(now: Date, minutesFromNow: number): Date {
  return new Date(now.getTime() + minutesFromNow * MINUTE_MS);
}

// One-tap ideas for a plan's title.
export const PLAN_IDEAS = ["Coffee", "Mensa", "Studying", "Lunch break"] as const;

export function myAnswer(plan: Plan, myId: string | null): PlanAnswer | null {
  return plan.answers.find((a) => a.userId === myId)?.answer ?? null;
}

// "Lena asked · Jonas and you are in". Names come from the radar's list of friends; someone
// who has left the group since (no name any more) isn't mentioned.
export function planSummary(plan: Plan, names: Map<string, string>, myId: string | null): string {
  const nameOf = (userId: string) => (userId === myId ? "you" : names.get(userId));
  const creator = plan.createdBy === myId ? "You asked" : `${names.get(plan.createdBy) ?? "Someone"} asked`;

  const going = plan.answers
    .filter((a) => a.answer === "in" && a.userId !== plan.createdBy)
    .map((a) => nameOf(a.userId))
    .filter((name): name is string => name !== undefined);

  if (going.length === 0) {
    return creator;
  }
  // "you" last reads naturally: "Jonas, Mia and you".
  going.sort((a, b) => (a === "you" ? 1 : b === "you" ? -1 : 0));
  const list = going.length === 1 ? going[0] : `${going.slice(0, -1).join(", ")} and ${going[going.length - 1]}`;
  const verb = going.length === 1 && going[0] !== "you" ? "is" : "are";
  return `${creator} · ${list} ${verb} in`;
}

// Soonest first: the next thing to go to is on top.
export function sortPlans(plans: Plan[]): Plan[] {
  return [...plans].sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
}
