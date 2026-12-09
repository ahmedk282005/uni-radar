import type { DetectionState } from "@/features/geofence/detection-state";

// How often we may ask people who keep "Show my building" off to turn it on (#202). The switch
// stays one tap away in Settings; this is only a nudge, so it must never feel like nagging:
// after "Not now" it stays away for two weeks, and after the third "Not now" for good.
export const PROMPT_GAP_MS = 14 * 24 * 60 * 60 * 1000;
export const MAX_DISMISSALS = 3;

// What this phone remembers about the nudge (per account, like the sharing switch itself).
export type PromptRecord = {
  userId: string;
  dismissals: number;
  lastDismissedAt: string | null;
};

export type PromptSituation = {
  isSharingOn: boolean;
  isGhostModeOn: boolean;
  // Sharing a building needs automatic detection; without it the nudge would promise something
  // that can't happen (and the detection card is already asking for that).
  detection: DetectionState | null;
  record: PromptRecord;
  now: Date;
};

export function shouldShowBuildingPrompt({ isSharingOn, isGhostModeOn, detection, record, now }: PromptSituation): boolean {
  if (isSharingOn || isGhostModeOn || detection !== "on") {
    return false;
  }
  if (record.dismissals >= MAX_DISMISSALS) {
    return false;
  }
  if (record.lastDismissedAt === null) {
    return true;
  }
  return now.getTime() - new Date(record.lastDismissedAt).getTime() >= PROMPT_GAP_MS;
}

// What to remember after "Not now".
export function afterDismissal(record: PromptRecord, now: Date): PromptRecord {
  return { ...record, dismissals: record.dismissals + 1, lastDismissedAt: now.toISOString() };
}
