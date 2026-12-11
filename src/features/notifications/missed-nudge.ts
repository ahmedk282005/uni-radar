import type { Plan } from "@/features/plans/types";

// "You missed 3 pings" (#254): what people with notifications off are told on the radar, and how
// rarely. Same manners as the building nudge (#202): "Not now" keeps it away for two weeks, it
// only comes back when there is something new, and after the third "Not now" never again.
export const NUDGE_GAP_MS = 14 * 24 * 60 * 60 * 1000;
export const MAX_NUDGE_DISMISSALS = 3;

// What this phone remembers (per account).
export type NudgeRecord = {
  userId: string;
  dismissals: number;
  lastDismissedAt: string | null;
  // pings + plans at the last "Not now": only more than that counts as something new.
  totalAtDismissal: number;
};

export type Missed = {
  // Pings (wave, coffee, …) that reached nobody because no phone had notifications on. Counted by
  // the server.
  pings: number;
  // Plans in your groups that you haven't answered, made by others. The app already has them.
  plans: number;
};

export function emptyRecord(userId: string): NudgeRecord {
  return { userId, dismissals: 0, lastDismissedAt: null, totalAtDismissal: 0 };
}

// Whether the card shows what was missed. Otherwise the ordinary "Turn on notifications" card (and
// its own "Not now") decides what is shown, so someone who said no here isn't asked again at once.
export function shouldShowMissed(missed: Missed, record: NudgeRecord, now: Date): boolean {
  const total = missed.pings + missed.plans;
  if (total === 0 || record.dismissals >= MAX_NUDGE_DISMISSALS) {
    return false;
  }
  if (record.lastDismissedAt === null) {
    return true;
  }
  const isQuiet = now.getTime() - new Date(record.lastDismissedAt).getTime() < NUDGE_GAP_MS;
  return !isQuiet && total > record.totalAtDismissal;
}

export function afterNudgeDismissal(record: NudgeRecord, missed: Missed, now: Date): NudgeRecord {
  return {
    ...record,
    dismissals: record.dismissals + 1,
    lastDismissedAt: now.toISOString(),
    totalAtDismissal: missed.pings + missed.plans,
  };
}

// Plans made by someone else that are still ahead and that you haven't answered. These are the
// plans someone without notifications wasn't told about.
export function openPlansWithoutYou(plans: Plan[], myId: string, now: Date): number {
  return plans.filter(
    (plan) =>
      plan.createdBy !== myId &&
      plan.startsAt.getTime() > now.getTime() &&
      !plan.answers.some((answer) => answer.userId === myId),
  ).length;
}
