import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { strings } from "@/lib/i18n/strings";

import { studySpacesStrings } from "./strings";
import { fetchSpaceReports } from "./study-spaces-api";
import type { SpaceReport } from "./study-spaces";

// Reports are short-lived, so the screen asks every minute while it's open, when you come back to
// the app, and right after you report. No Realtime: the reports live in a private table.
const REFRESH_EVERY_MS = 60 * 1000;

// The reports for the study spaces screen. Never throws: a failed refresh keeps the last answers
// and only shows an error while there are none.
export function useStudySpaces(): {
  reports: SpaceReport[] | null;
  error: string | null;
  isRefreshing: boolean;
  // Moves every refresh, so "10 min ago" keeps counting.
  now: Date;
  refresh: () => Promise<void>;
} {
  const [reports, setReports] = useState<SpaceReport[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [now, setNow] = useState(() => new Date());
  // Only the newest request may change the list (an older, slower answer is thrown away).
  const latestRequest = useRef(0);

  const refresh = useCallback(async () => {
    const request = ++latestRequest.current;
    setIsRefreshing(true);
    try {
      const next = await fetchSpaceReports();
      if (request === latestRequest.current) {
        setReports(next);
        setError(null);
      }
    } catch (e) {
      if (request === latestRequest.current) {
        setError(e instanceof Error ? e.message : strings(studySpacesStrings).loadError);
      }
    } finally {
      if (request === latestRequest.current) {
        setIsRefreshing(false);
        setNow(new Date());
      }
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const timer = setInterval(() => {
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

  return { reports, error, isRefreshing, now, refresh };
}
