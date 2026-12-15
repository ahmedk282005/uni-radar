import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState } from "react-native";

import { AvatarPhotoContext } from "@/components/ui/avatar-photo";
import { useSession } from "@/features/auth/SessionProvider";
import { useMyFriends } from "@/features/friends/MyFriendsProvider";
import { useMyGroups } from "@/features/groups/MyGroupsProvider";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/supabase";

import { photoLookup, photoVersions, sameVersions, type PhotoVersions } from "./photos";
import { fetchPeoplePhotos } from "./photos-api";

// Knows whose photos the signed-in person may see (#321) and hands them to every <Avatar> in the
// app through AvatarPhotoContext, so no screen has to pass photos around. Photos change rarely,
// so it asks the server once at sign-in, again when groups or friends change (someone new to
// see, or someone gone), when the app comes back to the front (at most every 2 minutes), and
// right after you change your own photo (refresh()).

type PeoplePhotosState = {
  // Whether the signed-in person has a photo, and since when (for Settings).
  myPhotoVersion: string | null;
  // Whether the server has answered for the signed-in person, so "no photo" is known, not a guess
  // (the photo suggestion waits for this).
  isLoaded: boolean;
  // Ask the server again (after you changed your own photo).
  refresh: () => void;
};

const PeoplePhotosContext = createContext<PeoplePhotosState | null>(null);

const FOREGROUND_REFRESH_MS = 2 * 60 * 1000;
const NO_PHOTOS: PhotoVersions = new Map();

export function PeoplePhotosProvider({ children }: { children: ReactNode }) {
  const { session } = useSession();
  const { groups } = useMyGroups();
  const { friends } = useMyFriends();
  const userId = session?.user.id ?? null;
  const accessToken = session?.access_token ?? null;
  // Tagged with whose answer it is, so a newer sign-in never shows someone else's list.
  const [loaded, setLoaded] = useState<{ forUserId: string; versions: PhotoVersions } | null>(null);
  const [reloads, setReloads] = useState(0);
  const lastLoad = useRef(0);

  // Changes whenever someone joins or leaves the people you see.
  const peopleKey = useMemo(
    () => [...groups.map((g) => `g${g.id}`), ...friends.map((f) => `f${f.id}`)].sort().join(","),
    [groups, friends],
  );

  useEffect(() => {
    if (userId === null) {
      return;
    }
    // An older answer that arrives after a newer load started is thrown away.
    let isCurrent = true;
    lastLoad.current = Date.now();
    fetchPeoplePhotos()
      .then((rows) => {
        if (!isCurrent) {
          return;
        }
        const next = photoVersions(rows);
        setLoaded((current) =>
          current !== null && current.forUserId === userId && sameVersions(current.versions, next)
            ? current
            : { forUserId: userId, versions: next },
        );
      })
      .catch(() => {
        // Offline, or a database without photos yet: keep what we had; initials show meanwhile.
      });
    return () => {
      isCurrent = false;
    };
  }, [userId, peopleKey, reloads]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active" && Date.now() - lastLoad.current > FOREGROUND_REFRESH_MS) {
        setReloads((n) => n + 1);
      }
    });
    return () => subscription.remove();
  }, []);

  const refresh = useCallback(() => setReloads((n) => n + 1), []);

  // Signed out, or someone else signed in and their answer isn't here yet: no photos.
  const shown = loaded !== null && loaded.forUserId === userId ? loaded.versions : NO_PHOTOS;

  const lookup = useMemo(
    () =>
      photoLookup(
        shown,
        accessToken === null ? null : { apiUrl: SUPABASE_URL, publishableKey: SUPABASE_PUBLISHABLE_KEY, accessToken },
      ),
    [shown, accessToken],
  );

  const isLoaded = loaded !== null && loaded.forUserId === userId;
  const state = useMemo(
    () => ({ myPhotoVersion: userId === null ? null : (shown.get(userId) ?? null), isLoaded, refresh }),
    [shown, userId, isLoaded, refresh],
  );

  return (
    <PeoplePhotosContext.Provider value={state}>
      <AvatarPhotoContext.Provider value={lookup}>{children}</AvatarPhotoContext.Provider>
    </PeoplePhotosContext.Provider>
  );
}

export function usePeoplePhotos(): PeoplePhotosState {
  const value = useContext(PeoplePhotosContext);
  if (value === null) {
    throw new Error("usePeoplePhotos must be used inside <PeoplePhotosProvider>.");
  }
  return value;
}
