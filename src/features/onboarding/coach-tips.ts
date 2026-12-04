// The short hints on the radar after joining a group (#16): shown one at a time, right under the
// thing they explain, because hints on the real screen stick where slides get skipped.

export type TipId = "you" | "here" | "plan";

export type Tip = { id: TipId; text: string };

// In the order they're shown. Plain data so the wording is easy to find and change.
export const TIPS: Tip[] = [
  {
    id: "you",
    text: "You're in the middle of the radar. Tap your circle to change your status by hand or add a note like “library, 2nd floor”.",
  },
  { id: "here", text: "Green means at uni right now. Only friends who are here show up on the radar." },
  { id: "plan", text: "Want company? Tap “New plan”, like “Mensa in 20 min”, and your friends answer “I'm in”." },
];

// The tip to show now: the first one not seen yet. If its target isn't on screen (the Plans
// section only appears once a friend has joined), nothing is shown until it is, so the tips never
// skip ahead out of order.
export function currentTip(seen: readonly TipId[], visible: ReadonlySet<TipId>): Tip | null {
  const next = TIPS.find((tip) => !seen.includes(tip.id));
  if (next === undefined || !visible.has(next.id)) {
    return null;
  }
  return next;
}

// "2 of 3" for the tip's corner.
export function tipPosition(id: TipId): string {
  return `${TIPS.findIndex((tip) => tip.id === id) + 1} of ${TIPS.length}`;
}

// Stored on the phone as a JSON list. Anything unreadable counts as "nothing seen yet".
export function parseSeenTips(stored: string | null): TipId[] {
  if (stored === null) return [];
  try {
    const value: unknown = JSON.parse(stored);
    if (!Array.isArray(value)) return [];
    return TIPS.map((tip) => tip.id).filter((id) => value.includes(id));
  } catch {
    return [];
  }
}

export const ALL_TIPS_SEEN: TipId[] = TIPS.map((tip) => tip.id);

export function isLastTip(id: TipId): boolean {
  return TIPS[TIPS.length - 1].id === id;
}
