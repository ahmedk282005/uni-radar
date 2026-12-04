import "@/lib/install-local-storage";

import * as Linking from "expo-linking";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { IS_WEB } from "@/lib/platform";

import { inviteCodeFromText, withoutInviteParam } from "./invite-link";

// Kept on the phone (browser storage on the web), so an invite survives signing up, confirming
// the email in another tab and coming back.
const PENDING_INVITE_KEY = "uni-radar.pending-invite";

type PendingInviteState = {
  // The invite code from a scanned QR code or an opened ?join= link, until joined or dismissed.
  pendingCode: string | null;
  setPendingCode: (code: string) => void;
  clearPendingCode: () => void;
};

const PendingInviteContext = createContext<PendingInviteState | null>(null);

export function PendingInviteProvider({ children }: { children: ReactNode }) {
  // The link that opened the app (on the web: the page's address), then any link opened while
  // it runs.
  const url = Linking.useLinkingURL();
  const [storedCode, setStoredCode] = useState(() => localStorage.getItem(PENDING_INVITE_KEY));
  // Each link counts once, so "Not now" sticks even if the hook reports the same link again.
  const [handledUrl, setHandledUrl] = useState<string | null>(null);

  // Counted in the very render that sees the link, like the reset link in
  // PasswordRecoveryProvider, so the sheet doesn't wait a render.
  const codeFromLink = url !== null && url !== handledUrl ? inviteCodeFromText(url) : null;

  function remember(code: string | null) {
    if (code === null) {
      localStorage.removeItem(PENDING_INVITE_KEY);
    } else {
      localStorage.setItem(PENDING_INVITE_KEY, code);
    }
    setStoredCode(code);
  }

  useEffect(() => {
    if (url === null || url === handledUrl) {
      return;
    }
    setHandledUrl(url);
    const code = inviteCodeFromText(url);
    if (code === null) {
      return;
    }
    remember(code);
    // A reload of the page shouldn't ask again after "Not now".
    if (IS_WEB) {
      window.history.replaceState(null, "", withoutInviteParam(window.location.href));
    }
  }, [url, handledUrl]);

  return (
    <PendingInviteContext.Provider
      value={{
        pendingCode: codeFromLink ?? storedCode,
        setPendingCode: (code) => remember(code),
        clearPendingCode: () => remember(null),
      }}
    >
      {children}
    </PendingInviteContext.Provider>
  );
}

export function usePendingInvite(): PendingInviteState {
  const value = useContext(PendingInviteContext);
  if (value === null) {
    throw new Error("usePendingInvite must be used inside <PendingInviteProvider>.");
  }
  return value;
}
