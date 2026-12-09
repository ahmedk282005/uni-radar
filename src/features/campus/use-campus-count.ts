import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { strings } from "@/lib/i18n/strings";

import { fetchCampusCount } from "./campus-api";
import type { CampusCount } from "./campus-count";
import { campusStrings } from "./strings";

// How often the number refreshes while the radar is open. Not live (Realtime): a count over
// everyone can't go through row-level security, which only shows your own groups.
const REFRESH_EVERY_MS = 2 * 60 * 1000;

// The campus number for the radar. `refresh` is what the radar calls with its own loading (first
// load, pull-to-refresh, back in the app), so the card arrives together with the friends; on top
// of that it refreshes itself every 2 minutes while the app is in front. Never throws: a failed
// refresh keeps the last number and only shows an error while there's no number at all.
export function useCampusCount(): {
  count: CampusCount | null;
  error: string | null;
  refresh: () => Promise<void>;
} {
  const [count, setCount] = useState<CampusCount | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Only the newest request may change the card (an older, slower answer is thrown away).
  const latestRequest = useRef(0);

  const refresh = useCallback(async () => {
    const request = ++latestRequest.current;
    try {
      const next = await fetchCampusCount();
      if (request === latestRequest.current) {
        setCount(next);
        setError(null);
      }
    } catch (e) {
      if (request === latestRequest.current) {
        setError(e instanceof Error ? e.message : strings(campusStrings).couldNotLoadCount);
      }
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      // Phones pause timers in the background anyway; the web version keeps them running.
      if (AppState.currentState === "active") {
        refresh();
      }
    }, REFRESH_EVERY_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  return { count, error, refresh };
}
