import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { strings } from "@/lib/i18n/strings";

import type { CampusCounts } from "./campus-counts";
import { fetchCampusCounts } from "./campus-map-api";
import { campusMapStrings } from "./strings";

// Like the campus number: not live (Realtime only sees people you know), so the map asks when it
// opens, when you come back to the app, and every 2 minutes while it's open.
const REFRESH_EVERY_MS = 2 * 60 * 1000;

// The numbers for the campus map. Never throws: a failed refresh keeps the last numbers and only
// shows an error while there are none.
export function useCampusCounts(): {
  counts: CampusCounts | null;
  error: string | null;
  isRefreshing: boolean;
  refresh: () => Promise<void>;
} {
  const [counts, setCounts] = useState<CampusCounts | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  // Only the newest request may change the map (an older, slower answer is thrown away).
  const latestRequest = useRef(0);

  const refresh = useCallback(async () => {
    const request = ++latestRequest.current;
    setIsRefreshing(true);
    try {
      const next = await fetchCampusCounts();
      if (request === latestRequest.current) {
        setCounts(next);
        setError(null);
      }
    } catch (e) {
      if (request === latestRequest.current) {
        setError(e instanceof Error ? e.message : strings(campusMapStrings).couldNotLoad);
      }
    } finally {
      if (request === latestRequest.current) {
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    // The first load starts right away; the state changes happen when the answer arrives.
    const first = setTimeout(refresh, 0);
    const timer = setInterval(() => {
      // Phones pause timers in the background anyway; the web version keeps them running.
      if (AppState.currentState === "active") {
        refresh();
      }
    }, REFRESH_EVERY_MS);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        refresh();
      }
    });
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      subscription.remove();
    };
  }, [refresh]);

  return { counts, error, isRefreshing, refresh };
}
