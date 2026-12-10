import { CAMPUS_MOODS } from "./moods";
import { fetchMoodsToday, setMyMood } from "./mood-api";
import { useTodayCounts } from "./use-today-counts";

// Today's campus moods (#283) and your own, for the radar's campus card.
export function useCampusMood() {
  return useTodayCounts(fetchMoodsToday, setMyMood, CAMPUS_MOODS);
}
