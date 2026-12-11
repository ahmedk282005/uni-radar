import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { AppState } from "react-native";

import { useSession } from "@/features/auth/SessionProvider";

import {
  answerFriendRequest,
  fetchFriendRequests,
  fetchFriends,
  fetchMyFriendCode,
  removeFriend as removeFriendOnServer,
  renewFriendCode,
  sendFriendRequest,
  sendFriendRequestToMember,
} from "./friends-api";
import { incomingRequests, outgoingRequests, withFriend, withoutRequest } from "./friend-list";
import type { Friend, FriendRequest, SentRequest } from "./types";
import { strings } from "@/lib/i18n/strings";
import { friendStrings } from "./strings";

// Friendships have no live updates (their tables are private, and Realtime only sends rows the
// app may read), so the lists are loaded again this often while the app is open, and whenever
// it comes back to the foreground. Enough to notice a new request within a minute.
const REFRESH_MS = 60 * 1000;

type MyFriendsState = {
  // Alphabetical; empty = none yet (or signed out).
  friends: Friend[];
  // Requests waiting for your answer, and requests you sent ("Request sent"), newest first.
  incoming: FriendRequest[];
  outgoing: FriendRequest[];
  // Until the first answer for the signed-in person has arrived.
  isLoading: boolean;
  // What went wrong with the last load. Lists already loaded stay.
  error: string | null;
  // Load again in the background (pull to refresh, "Try again").
  reload: () => void;
  // The actions below update the lists at once, then load them again from the server. They
  // throw an Error with a message to show.
  sendRequest: (code: string) => Promise<SentRequest>;
  // Same, to someone from one of your groups (tapped in the member list): no code needed.
  sendRequestToMember: (personId: string) => Promise<SentRequest>;
  answerRequest: (personId: string, accept: boolean) => Promise<void>;
  removeFriend: (personId: string) => Promise<void>;
  // Your own friend code, once something asked for it (it's made on first use).
  myCode: string | null;
  loadMyCode: () => Promise<string>;
  renewMyCode: () => Promise<string>;
};

// Which person a loaded result belongs to, so a previous account's friends never show.
type Loaded = { forUserId: string; friends: Friend[]; requests: FriendRequest[]; error: string | null };
type LoadedCode = { forUserId: string; code: string };

const MyFriendsContext = createContext<MyFriendsState | null>(null);

// Must sit inside <SessionProvider>: it loads again whenever someone else signs in. The root
// layout needs it to decide who gets past the start screen (a friend counts like a group).
export function MyFriendsProvider({ children }: { children: ReactNode }) {
  const { session } = useSession();
  const userId = session?.user.id ?? null;

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [loadedCode, setLoadedCode] = useState<LoadedCode | null>(null);
  // Changing this number runs the load again (without clearing what's on screen).
  const [reloadCount, setReloadCount] = useState(0);
  const reload = () => setReloadCount((count) => count + 1);

  useEffect(() => {
    if (userId === null) {
      return;
    }
    // Set to false when a newer load starts or someone else signs in: an older answer is thrown
    // away, so it can't undo a change made since.
    let isCurrent = true;
    Promise.all([fetchFriends(), fetchFriendRequests()])
      .then(([friends, requests]) => {
        if (isCurrent) {
          setLoaded({ forUserId: userId, friends, requests, error: null });
        }
      })
      .catch((e: unknown) => {
        if (!isCurrent) {
          return;
        }
        const error = e instanceof Error ? e.message : strings(friendStrings).couldNotLoadFriends;
        setLoaded((previous) =>
          previous !== null && previous.forUserId === userId
            ? { ...previous, error }
            : { forUserId: userId, friends: [], requests: [], error },
        );
      });
    return () => {
      isCurrent = false;
    };
  }, [userId, reloadCount]);

  // Again every minute while the app is open, and on coming back to it.
  useEffect(() => {
    if (userId === null) {
      return;
    }
    const timer = setInterval(() => {
      if (AppState.currentState === "active") {
        reload();
      }
    }, REFRESH_MS);
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        reload();
      }
    });
    return () => {
      clearInterval(timer);
      listener.remove();
    };
  }, [userId]);

  const current = loaded !== null && loaded.forUserId === userId ? loaded : null;
  const friends = current?.friends ?? [];
  const requests = current?.requests ?? [];

  // Changes the lists of the person who is signed in right now, and nobody else's.
  function change(update: (state: { friends: Friend[]; requests: FriendRequest[] }) => Partial<Loaded>) {
    if (userId === null) {
      return;
    }
    setLoaded((previous) =>
      previous !== null && previous.forUserId === userId ? { ...previous, ...update(previous) } : previous,
    );
  }

  // Shows the answer of a "send request" call at once, then loads the lists again.
  function applySent(result: SentRequest): SentRequest {
    if (result.status === "accepted") {
      change((state) => ({
        friends: withFriend(state.friends, { id: result.personId, displayName: result.displayName, since: new Date() }),
        requests: withoutRequest(state.requests, result.personId),
      }));
    } else {
      const request: FriendRequest = {
        personId: result.personId,
        displayName: result.displayName,
        direction: "outgoing",
        sentAt: new Date(),
      };
      // A repeated request keeps its place once the server answers; until then it goes on top.
      change((state) => ({ requests: [request, ...withoutRequest(state.requests, result.personId)] }));
    }
    reload();
    return result;
  }

  async function sendRequest(code: string): Promise<SentRequest> {
    return applySent(await sendFriendRequest(code));
  }

  async function sendRequestToMember(personId: string): Promise<SentRequest> {
    return applySent(await sendFriendRequestToMember(personId));
  }

  async function answerRequest(personId: string, accept: boolean): Promise<void> {
    await answerFriendRequest(personId, accept);
    change((state) => {
      const request = state.requests.find((r) => r.personId === personId);
      return {
        requests: withoutRequest(state.requests, personId),
        friends:
          accept && request !== undefined
            ? withFriend(state.friends, { id: personId, displayName: request.displayName, since: new Date() })
            : state.friends,
      };
    });
    reload();
  }

  async function removeFriend(personId: string): Promise<void> {
    await removeFriendOnServer(personId);
    change((state) => ({
      friends: state.friends.filter((friend) => friend.id !== personId),
      requests: withoutRequest(state.requests, personId),
    }));
    reload();
  }

  async function loadMyCode(): Promise<string> {
    const code = await fetchMyFriendCode();
    if (userId !== null) {
      setLoadedCode({ forUserId: userId, code });
    }
    return code;
  }

  async function renewMyCode(): Promise<string> {
    const code = await renewFriendCode();
    if (userId !== null) {
      setLoadedCode({ forUserId: userId, code });
    }
    return code;
  }

  const value: MyFriendsState = {
    friends,
    incoming: incomingRequests(requests),
    outgoing: outgoingRequests(requests),
    isLoading: userId !== null && current === null,
    error: current?.error ?? null,
    reload,
    sendRequest,
    sendRequestToMember,
    answerRequest,
    removeFriend,
    myCode: loadedCode !== null && loadedCode.forUserId === userId ? loadedCode.code : null,
    loadMyCode,
    renewMyCode,
  };

  return <MyFriendsContext.Provider value={value}>{children}</MyFriendsContext.Provider>;
}

export function useMyFriends(): MyFriendsState {
  const value = useContext(MyFriendsContext);
  if (value === null) {
    throw new Error("useMyFriends must be used inside <MyFriendsProvider>.");
  }
  return value;
}
