import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { myChoice, withMyChoice, type TodayCount } from "./today-counts";

// Like the campus number: refreshed by the screen's own loading and every 2 minutes while open.
const REFRESH_EVERY_MS = 2 * 60 * 1000;

// Today's counts for campus mood (#283) or Mensa call (#285), and your own pick. `pick` shows the
// tap at once and saves it; tapping your own pick again takes it back. A failed save puts the
// counts back and shows `error` until the next success. A failed load just keeps what's there
// (or nothing): it's a small extra, not worth a red line on the radar.
export function useTodayCounts<T extends string>(
  fetchCounts: () => Promise<TodayCount<T>[]>,
  saveChoice: (choice: T | null) => Promise<void>,
  order: readonly T[],
): {
  counts: TodayCount<T>[] | null;
  error: string | null;
  pick: (choice: T) => void;
  refresh: () => Promise<void>;
} {
  const [counts, setCounts] = useState<TodayCount<T>[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Only the newest load or save may change the counts.
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    const request = ++latest.current;
    try {
      const next = await fetchCounts();
      if (request === latest.current) {
        setCounts(next);
        setError(null);
      }
    } catch {
      // Keep the last counts.
    }
  }, [fetchCounts]);

  useEffect(() => {
    let isCurrent = true;
    fetchCounts()
      .then((next) => {
        if (isCurrent) {
          setCounts(next);
        }
      })
      .catch(() => {});
    const timer = setInterval(() => {
      if (AppState.currentState === "active") {
        refresh();
      }
    }, REFRESH_EVERY_MS);
    return () => {
      isCurrent = false;
      clearInterval(timer);
    };
  }, [fetchCounts, refresh]);

  const pick = useCallback(
    (choice: T) => {
      if (counts === null) {
        return;
      }
      const before = counts;
      const next = myChoice(before) === choice ? null : choice;
      const request = ++latest.current;
      setCounts(withMyChoice(before, next, order));
      setError(null);
      saveChoice(next)
        .then(() => (request === latest.current ? refresh() : undefined))
        .catch((e: unknown) => {
          if (request === latest.current) {
            setCounts(before);
            setError(e instanceof Error ? e.message : null);
          }
        });
    },
    [counts, order, refresh, saveChoice],
  );

  return { counts, error, pick, refresh };
}
