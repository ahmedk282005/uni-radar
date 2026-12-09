// Mensa dish ratings (#245): reading everyone's averages and saving your own stars.
// supabase/migrations/…_mensa_ratings.sql has the rules (today only, one rating each, no names).
import { strings } from "@/lib/i18n/strings";
import { supabase } from "@/lib/supabase";

import { parseRatings, type DishRating } from "./ratings";
import { mensaStrings } from "./strings";

// Averages for the dishes on screen (by the name the app shows). Dishes nobody has rated yet
// aren't in the map.
export async function fetchRatings(dishes: string[]): Promise<Map<string, DishRating>> {
  const { data, error } = await supabase.rpc("mensa_dish_ratings", { dishes });
  if (error) {
    throw new Error(strings(mensaStrings).ratingsLoadError);
  }
  return parseRatings(data);
}

// Your stars for a dish today, 1-5; 0 takes your rating back.
export async function rateDish(dish: string, stars: number): Promise<void> {
  const { error } = await supabase.rpc("rate_mensa_dish", { dish, stars });
  if (error) {
    // 54000: more than 30 dishes rated today (only someone filling the table with junk gets there).
    throw new Error(error.code === "54000" ? strings(mensaStrings).tooManyRatings : strings(mensaStrings).ratingSaveError);
  }
}
