import type { SharedStatus } from "@/features/presence/types";

// Registering the circles again makes the phone report at once whether it's inside or outside
// them. That's how a missed departure gets corrected, and it also brings back circles the
// phone dropped on its own.
//
// While "at uni", every background run checks (Android runs them every 15 minutes or more):
// a missed departure is the failure that matters. Otherwise every 2 hours is enough to repair
// dropped circles, since arrivals are reported reliably.
export const RECHECK_WHILE_AT_UNI_MS = 10 * 60 * 1000;
export const RECHECK_OTHERWISE_MS = 2 * 60 * 60 * 1000;
// Opening the app checks too, but not more than this often.
export const RECHECK_ON_OPEN_MS = 2 * 60 * 1000;

export function shouldReRegister(
  campus: SharedStatus | null,
  lastReRegister: Date | null,
  now: Date,
  minimumGapMs: number = campus === "at_uni" ? RECHECK_WHILE_AT_UNI_MS : RECHECK_OTHERWISE_MS,
): boolean {
  if (lastReRegister === null) {
    return true;
  }
  return now.getTime() - lastReRegister.getTime() >= minimumGapMs;
}
