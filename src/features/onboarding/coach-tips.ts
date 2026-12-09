import { strings } from "@/lib/i18n/strings";

import { guideStrings } from "./guide-strings";

// The short hints on the radar after joining a group (#16): shown one at a time, right under the
// thing they explain, because hints on the real screen stick where slides get skipped.

export type TipId = "you" | "here" | "plan";

export type Tip = { id: TipId; text: string };

// In the order they're shown. The words are in guide-strings.ts.
const TIP_IDS: TipId[] = ["you", "here", "plan"];

function tipText(id: TipId): string {
  const s = strings(guideStrings);
  return { you: s.tipYou, here: s.tipHere, plan: s.tipPlan }[id];
}

// The tip to show now: the first one not seen yet. If its target isn't on screen (the Plans
// section only appears once a friend has joined), nothing is shown until it is, so the tips never
// skip ahead out of order.
export function currentTip(seen: readonly TipId[], visible: ReadonlySet<TipId>): Tip | null {
  const next = TIP_IDS.find((id) => !seen.includes(id));
  if (next === undefined || !visible.has(next)) {
    return null;
  }
  return { id: next, text: tipText(next) };
}

// "Tip 2 of 3" for the tip's corner.
export function tipPosition(id: TipId): string {
  return strings(guideStrings).tipPosition(TIP_IDS.indexOf(id) + 1, TIP_IDS.length);
}

// Stored on the phone as a JSON list. Anything unreadable counts as "nothing seen yet".
export function parseSeenTips(stored: string | null): TipId[] {
  if (stored === null) return [];
  try {
    const value: unknown = JSON.parse(stored);
    if (!Array.isArray(value)) return [];
    return TIP_IDS.filter((id) => value.includes(id));
  } catch {
    return [];
  }
}

export const ALL_TIPS_SEEN: TipId[] = [...TIP_IDS];

export function isLastTip(id: TipId): boolean {
  return TIP_IDS[TIP_IDS.length - 1] === id;
}
