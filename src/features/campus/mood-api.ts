// Campus mood (#283). supabase/migrations/…_campus_mood_mensa_call_early_bird.sql keeps one mood
// per person for today and hands out counts only.
import { strings } from "@/lib/i18n/strings";
import { supabase } from "@/lib/supabase";

import { CAMPUS_MOODS, type CampusMood } from "./moods";
import { campusStrings } from "./strings";
import { parseTodayCounts, type TodayCount } from "./today-counts";

export async function fetchMoodsToday(): Promise<TodayCount<CampusMood>[]> {
  const { data, error } = await supabase.rpc("campus_moods_today");
  const counts = error ? null : parseTodayCounts(data, "mood", CAMPUS_MOODS);
  if (counts === null) {
    throw new Error(strings(campusStrings).moodLoadError);
  }
  return counts;
}

// null takes your mood back.
export async function setMyMood(mood: CampusMood | null): Promise<void> {
  const { error } = await supabase.rpc("set_my_campus_mood", { new_mood: mood });
  if (error) {
    throw new Error(strings(campusStrings).moodSaveError);
  }
}
