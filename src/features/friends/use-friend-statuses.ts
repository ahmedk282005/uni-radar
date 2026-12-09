import { useEffect, useRef, useState } from "react";

import { fetchPeople } from "@/features/presence/fetch-members";
import type { Member } from "@/features/presence/types";
import { useLivePresence } from "@/features/presence/use-live-presence";
import { strings } from "@/lib/i18n/strings";
import { friendStrings } from "./strings";

export type FriendStatuses = {
  // Each friend's status by id; a friend missing here is still loading (or was just removed).
  byId: Map<string, Member>;
  // When the statuses arrived: the "now" for the 12 h "no signal" rule.
  loadedAt: Date;
  error: string | null;
  retry: () => void;
};

// Your friends' statuses for the Friends list on the Groups tab, kept up to date like a group's
// member list: again when a status changes (Realtime: friends' presence rows are readable since
// #96, so their changes arrive like everyone else's) and when the app comes back.
export function useFriendStatuses(friendIds: string[]): FriendStatuses {
  const [byId, setById] = useState<Map<string, Member>>(() => new Map());
  const [loadedAt, setLoadedAt] = useState(() => new Date());
  const [error, setError] = useState<string | null>(null);
  // Only the newest request may update the screen (an older, slower one is thrown away).
  const latestRequest = useRef(0);
  const key = friendIds.join(",");

  async function load() {
    const request = ++latestRequest.current;
    try {
      const people = await fetchPeople(friendIds);
      if (request !== latestRequest.current) return;
      setById(new Map(people.map((person) => [person.id, person])));
      setLoadedAt(new Date());
      setError(null);
    } catch (loadError) {
      if (request !== latestRequest.current) return;
      setError(loadError instanceof Error ? loadError.message : strings(friendStrings).couldNotLoadFriends);
    }
  }

  // The effect and the live subscription call the latest `load` (which knows the current ids)
  // through a ref; the subscription keeps the first function it gets.
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });

  useEffect(() => {
    loadRef.current();
  }, [key]);

  useLivePresence(() => {
    loadRef.current();
  });

  return {
    byId,
    loadedAt,
    error,
    retry: () => {
      setError(null);
      loadRef.current();
    },
  };
}
