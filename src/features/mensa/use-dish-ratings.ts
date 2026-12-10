import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { strings } from "@/lib/i18n/strings";

import { fetchRatings, rateDish } from "./ratings-api";
import { NO_RATING, withMyStars, type DishRating } from "./ratings";
import { mensaStrings } from "./strings";

// While the menu is open, everyone's ratings refresh this often: lunch is when they come in.
const REFRESH_EVERY_MS = 2 * 60 * 1000;

// Everyone's ratings for the dishes on screen (#245). A tap changes the stars at once and goes
// back to the server's numbers if saving fails, like "I'm going" on events.
export function useDishRatings(dishes: string[]) {
  // One string, so a new array with the same dishes doesn't reload.
  const key = dishes.join("\n");
  const [ratings, setRatings] = useState<Map<string, DishRating>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  // Only the newest load may change the screen (an older, slower answer is thrown away).
  const latestLoad = useRef(0);
  // Dishes whose rating is being saved: a reload mustn't undo the tap meanwhile.
  const saving = useRef(new Set<string>());

  const load = useCallback(async () => {
    const names = key === "" ? [] : key.split("\n");
    const thisLoad = ++latestLoad.current;
    if (names.length === 0) {
      setRatings(new Map());
      return;
    }
    try {
      const next = await fetchRatings(names);
      if (thisLoad !== latestLoad.current) return;
      setRatings((previous) => {
        for (const dish of saving.current) {
          const onScreen = previous.get(dish);
          if (onScreen === undefined) next.delete(dish);
          else next.set(dish, onScreen);
        }
        return next;
      });
      setError(null);
    } catch (e) {
      if (thisLoad !== latestLoad.current) return;
      setError(e instanceof Error ? e.message : strings(mensaStrings).ratingsLoadError);
    }
  }, [key]);

  useFocusEffect(
    useCallback(() => {
      load();
      const timer = setInterval(load, REFRESH_EVERY_MS);
      return () => clearInterval(timer);
    }, [load]),
  );

  const rate = useCallback(
    async (dish: string, stars: number) => {
      setRatings((previous) => new Map(previous).set(dish, withMyStars(previous.get(dish) ?? NO_RATING, stars)));
      setSaveError(null);
      saving.current.add(dish);
      try {
        await rateDish(dish, stars);
        saving.current.delete(dish);
      } catch (e) {
        // Back to what the server has (the tap didn't count).
        saving.current.delete(dish);
        setSaveError(e instanceof Error ? e.message : strings(mensaStrings).ratingSaveError);
        await load();
      }
    },
    [load],
  );

  return { ratings, error, saveError, rate, refresh: load };
}
