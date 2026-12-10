import type { TodayCount } from "@/features/campus/today-counts";

// Mensa call (#285): "I want Mensa at 12:00", and how many want to go at each time today. The same
// list is in the database (…_campus_mood_mensa_call_early_bird.sql, private.mensa_call_slots());
// mensa-call.test.ts checks the two match.
export const MENSA_CALL_SLOTS = ["11:30", "12:00", "12:30", "13:00", "13:30"] as const;

export type MensaCallSlot = (typeof MENSA_CALL_SLOTS)[number];

// The time most people want (the earlier one on a tie), for the line on the radar's campus card.
export function busiestSlot(counts: TodayCount<MensaCallSlot>[]): TodayCount<MensaCallSlot> | null {
  let best: TodayCount<MensaCallSlot> | null = null;
  for (const count of counts) {
    if (best === null || count.people > best.people) {
      best = count;
    }
  }
  return best;
}
