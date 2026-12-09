import { useCallback, useRef, useState } from "react";

import { useSession } from "@/features/auth/SessionProvider";

import { buildGoing, type CampusEvent, type Going } from "./events";
import { fetchEvents, fetchGoing } from "./events-api";

// What the radar's events line needs: today's events, who of your people is going, and when
// that was checked. The line itself is worked out while drawing, so it follows the language.
export type EventsToday = { events: CampusEvent[]; going: Map<string, Going>; checkedAt: Date };

// The radar's one line about events (#217, owner's pick "Both"): only when some of your groups
// or friends are going to something today. `refresh` is called by the radar's own loading, so
// the line arrives with the friends. Never throws: no line is the quiet way to fail.
export function useFriendsGoingToday(): { today: EventsToday | null; refresh: () => Promise<void> } {
  const { session } = useSession();
  const myId = session?.user.id ?? "";
  const [today, setToday] = useState<EventsToday | null>(null);
  const latestRequest = useRef(0);

  const refresh = useCallback(async () => {
    const request = ++latestRequest.current;
    try {
      const rows = await fetchGoing();
      // Usually nobody you know is going anywhere: then the events aren't even asked for.
      if (!rows.some((row) => row.userId !== myId)) {
        if (request === latestRequest.current) setToday(null);
        return;
      }
      const now = new Date();
      const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      const events = await fetchEvents(now, endOfToday);
      if (request !== latestRequest.current) return;
      setToday({ events, going: buildGoing(rows, new Map(), myId), checkedAt: now });
    } catch {
      // Keep the last line: a failed refresh shouldn't make it flicker away.
    }
  }, [myId]);

  return { today, refresh };
}
