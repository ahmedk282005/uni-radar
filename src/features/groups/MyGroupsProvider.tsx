import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { useSession } from "@/features/auth/SessionProvider";
import { strings } from "@/lib/i18n/strings";

import { replaceGroup } from "./group-list";
import { fetchMyGroups } from "./groups-api";
import { groupStrings } from "./strings";
import type { Group } from "./types";

type MyGroupsState = {
  // All groups the user is in, oldest first; empty = not in a group yet (or signed out).
  groups: Group[];
  isLoading: boolean;
  error: string | null;
  // Load the groups again, e.g. after a network error.
  reload: () => void;
  // After creating or joining a group: adds it without another request.
  addGroup: (group: Group) => void;
  // After a rename or a new invite code.
  updateGroup: (group: Group) => void;
  // After leaving a group.
  removeGroup: (groupId: number) => void;
};

// Which user a loaded result belongs to — see `current` below.
type LoadedGroups = {
  forUserId: string;
  groups: Group[];
  error: string | null;
};

const MyGroupsContext = createContext<MyGroupsState | null>(null);

// Must sit inside <SessionProvider>: it reloads whenever a different user signs in.
export function MyGroupsProvider({ children }: { children: ReactNode }) {
  const { session } = useSession();
  const userId = session?.user.id ?? null;

  const [loaded, setLoaded] = useState<LoadedGroups | null>(null);
  // Changing this number re-runs the effect below (used by reload()).
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    if (userId === null) {
      return;
    }
    // Set to false by the cleanup below if the user changes (or reload() is called)
    // before the request finishes, so an outdated answer is thrown away.
    let isCurrent = true;

    fetchMyGroups()
      .then((groups) => {
        if (isCurrent) {
          setLoaded({ forUserId: userId, groups, error: null });
        }
      })
      .catch((e: unknown) => {
        if (isCurrent) {
          const message = e instanceof Error ? e.message : strings(groupStrings).couldNotLoadGroups;
          setLoaded({ forUserId: userId, groups: [], error: message });
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [userId, reloadCount]);

  // A result loaded for a previous user doesn't count. Without this check, signing in
  // as someone else could briefly show the previous user's groups (or the wrong screen).
  const current = loaded !== null && loaded.forUserId === userId ? loaded : null;
  const groups = current?.groups ?? [];

  function setGroups(change: (groups: Group[]) => Group[]) {
    if (userId !== null && current !== null) {
      setLoaded({ ...current, groups: change(current.groups) });
    }
  }

  const value: MyGroupsState = {
    groups,
    error: current?.error ?? null,
    isLoading: userId !== null && current === null,
    reload: () => {
      setLoaded(null);
      setReloadCount((count) => count + 1);
    },
    addGroup: (group) => {
      if (userId === null) {
        return;
      }
      if (current === null) {
        setLoaded({ forUserId: userId, groups: [group], error: null });
      } else {
        // Joining a group you're already in is harmless on the server; don't list it twice.
        setGroups((list) => [...list.filter((g) => g.id !== group.id), group]);
      }
    },
    updateGroup: (group) => setGroups((list) => replaceGroup(list, group)),
    removeGroup: (groupId) => setGroups((list) => list.filter((g) => g.id !== groupId)),
  };

  return <MyGroupsContext.Provider value={value}>{children}</MyGroupsContext.Provider>;
}

export function useMyGroups(): MyGroupsState {
  const value = useContext(MyGroupsContext);
  if (value === null) {
    throw new Error("useMyGroups must be used inside <MyGroupsProvider>.");
  }
  return value;
}
