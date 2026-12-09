import "@/lib/install-local-storage";

import * as Linking from "expo-linking";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { IS_WEB } from "@/lib/platform";

import { friendCodeFromLink, withoutFriendParam } from "./friend-link";

// Kept on the phone (browser storage on the web), so a friend link survives signing up,
// confirming the email in another tab and coming back. Same idea as a group invite link (#65).
const PENDING_FRIEND_KEY = "uni-radar.pending-friend";

type PendingFriendLinkState = {
  // The code from an opened ?friend= link, until the request is sent or dismissed.
  pendingFriendCode: string | null;
  clearPendingFriendCode: () => void;
};

const PendingFriendLinkContext = createContext<PendingFriendLinkState | null>(null);

export function PendingFriendLinkProvider({ children }: { children: ReactNode }) {
  // The link that opened the app (on the web: the page's address), then any link opened while
  // it runs.
  const url = Linking.useLinkingURL();
  const [storedCode, setStoredCode] = useState(() => localStorage.getItem(PENDING_FRIEND_KEY));
  // Each link counts once, so "Not now" sticks even if the hook reports the same link again.
  const [handledUrl, setHandledUrl] = useState<string | null>(null);

  // Counted in the very render that sees the link, so the sheet doesn't wait a render.
  const codeFromLink = url !== null && url !== handledUrl ? friendCodeFromLink(url) : null;

  function remember(code: string | null) {
    if (code === null) {
      localStorage.removeItem(PENDING_FRIEND_KEY);
      // Again once it's dealt with: the router may have put the address back as it opened, and
      // a reload of the page shouldn't ask again after "Not now".
      if (IS_WEB) {
        window.history.replaceState(window.history.state, "", withoutFriendParam(window.location.href));
      }
    } else {
      localStorage.setItem(PENDING_FRIEND_KEY, code);
    }
    setStoredCode(code);
  }

  useEffect(() => {
    if (url === null || url === handledUrl) {
      return;
    }
    setHandledUrl(url);
    const code = friendCodeFromLink(url);
    if (code === null) {
      return;
    }
    remember(code);
    // A reload of the page shouldn't ask again after "Not now".
    if (IS_WEB) {
      window.history.replaceState(null, "", withoutFriendParam(window.location.href));
    }
  }, [url, handledUrl]);

  return (
    <PendingFriendLinkContext.Provider
      value={{ pendingFriendCode: codeFromLink ?? storedCode, clearPendingFriendCode: () => remember(null) }}
    >
      {children}
    </PendingFriendLinkContext.Provider>
  );
}

export function usePendingFriendLink(): PendingFriendLinkState {
  const value = useContext(PendingFriendLinkContext);
  if (value === null) {
    throw new Error("usePendingFriendLink must be used inside <PendingFriendLinkProvider>.");
  }
  return value;
}
