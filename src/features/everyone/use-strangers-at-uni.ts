import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { fetchStrangersAtUni } from "./everyone-api";

// Like the campus number: not live (Realtime goes through row-level security, which only shows
// people you know), so it refreshes with the radar and every 2 minutes while the app is in front.
const REFRESH_EVERY_MS = 2 * 60 * 1000;

// Everyone at uni whom you don't know, as avatars, for the radar's Everyone (#122). `refresh` is
// what the radar calls with its own loading (first load, pull-to-refresh, back in the app), so the
// avatars arrive together with your friends. Never throws: a failed refresh keeps the last avatars,
// and before the first answer there are none (the radar still shows the people you know).
export function useStrangersAtUni(): { avatars: string[]; refresh: () => Promise<void> } {
  const [avatars, setAvatars] = useState<string[]>([]);
  // Only the newest request may change the radar (an older, slower answer is thrown away).
  const latestRequest = useRef(0);

  const refresh = useCallback(async () => {
    const request = ++latestRequest.current;
    try {
      const next = await fetchStrangersAtUni();
      if (request === latestRequest.current) {
        setAvatars(next);
      }
    } catch {
      // The campus number card next to it already says when the connection is the problem.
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

  return { avatars, refresh };
}
