import { strings } from "@/lib/i18n/strings";

import { campusStrings } from "./strings";

// Campus mood (#283): one emoji for your day; the campus card shows today's counts. The same list,
// in the same order, is in the database (…_campus_mood_mensa_call_early_bird.sql,
// private.campus_mood_choices()); moods.test.ts checks the two match.
export const CAMPUS_MOODS = ["☕", "📚", "😵", "😴", "🎉", "😎"] as const;

export type CampusMood = (typeof CAMPUS_MOODS)[number];

// What each mood means, for screen readers ("Coffee").
export function moodName(mood: CampusMood): string {
  const s = strings(campusStrings);
  const names: Record<CampusMood, string> = {
    "☕": s.moodCoffee,
    "📚": s.moodStudying,
    "😵": s.moodExams,
    "😴": s.moodTired,
    "🎉": s.moodParty,
    "😎": s.moodChilling,
  };
  return names[mood];
}
