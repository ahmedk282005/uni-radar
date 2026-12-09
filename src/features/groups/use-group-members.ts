import { useEffect, useRef, useState } from "react";

import { fetchMembers } from "@/features/presence/fetch-members";
import type { Member } from "@/features/presence/types";
import { useLivePresence } from "@/features/presence/use-live-presence";
import { strings } from "@/lib/i18n/strings";

import { groupStrings } from "./strings";

export type GroupMembersState = {
  // null until the first load worked.
  members: Member[] | null;
  // What went wrong with the last load, or null. With `members` already there, the old list
  // stays on screen and this is only a small line under it.
  error: string | null;
  // When `members` arrived: the "now" for the 12 h "no signal" rule.
  loadedAt: Date;
  // For "Try again": clears the error (so the spinner shows) and loads again.
  retry: () => void;
};

// Everyone in one group, kept up to date while the group page is open: again whenever a
// friend's status changes and when the app comes back to the foreground (same as the radar).
// RLS only returns members of groups you're in, so this needs no checks of its own.
export function useGroupMembers(groupId: number | null): GroupMembersState {
  const [members, setMembers] = useState<Member[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadedAt, setLoadedAt] = useState(() => new Date());
  // Only the newest request may update the screen (an older, slower one is thrown away).
  const latestRequest = useRef(0);

  async function load() {
    // E.g. right after leaving the group: nothing to load any more.
    if (groupId === null) {
      return;
    }
    const request = ++latestRequest.current;
    try {
      const result = await fetchMembers(groupId);
      if (request !== latestRequest.current) return;
      setMembers(result);
      setLoadedAt(new Date());
      setError(null);
    } catch (loadError) {
      if (request !== latestRequest.current) return;
      setError(loadError instanceof Error ? loadError.message : strings(groupStrings).couldNotLoadMembers);
    }
  }

  // The effect and the live subscription call the latest `load` through a ref; the
  // subscription keeps the first function it gets (see use-live-presence.ts).
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });

  useEffect(() => {
    loadRef.current();
  }, [groupId]);

  useLivePresence(() => {
    loadRef.current();
  });

  return {
    members,
    error,
    loadedAt,
    retry: () => {
      setError(null);
      loadRef.current();
    },
  };
}
