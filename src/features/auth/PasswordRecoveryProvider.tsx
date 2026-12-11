import * as Linking from "expo-linking";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { IS_WEB } from "@/lib/platform";

import { signOut, startRecoverySession } from "./auth-api";
import { parseRecoveryLink } from "./recovery-link";
import { strings } from "@/lib/i18n/strings";
import { authStrings } from "./strings";

type RecoveryState = {
  // True from opening a reset link until the new password is saved or the person cancels.
  // The root layout then allows only the reset screen: the link signs the person in, and
  // without this they'd land on the radar before choosing a new password.
  isRecovering: boolean;
  // Signing in with the link's code (or tokens) is still running.
  isStarting: boolean;
  // Why the link can't be used (expired, already used, offline), shown on the reset screen.
  problem: string | null;
  finish: () => void;
  cancel: () => Promise<void>;
};

const RecoveryContext = createContext<RecoveryState | null>(null);

export function PasswordRecoveryProvider({ children }: { children: ReactNode }) {
  // The link that opened the app, then any link opened while it runs.
  const url = Linking.useLinkingURL();
  const [isRecovering, setIsRecovering] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // Each link is used once, even if the hook reports it again.
  const [handledUrl, setHandledUrl] = useState<string | null>(null);

  // A reset link that the effect below hasn't picked up yet already counts in this render, so
  // the reset screen's guard is true from the first render that sees the link, not one render
  // later. A guard that is still false when the router opens /reset-password shows "Unmatched
  // Route" instead of the screen.
  const pendingLink = url !== null && url !== handledUrl ? parseRecoveryLink(url) : null;

  useEffect(() => {
    if (url === null || url === handledUrl) {
      return;
    }
    const link = parseRecoveryLink(url);
    if (link === null) {
      return;
    }
    setHandledUrl(url);
    forgetLinkInAddressBar();
    setIsRecovering(true);
    if (link.kind === "problem") {
      setProblem(link.message);
      return;
    }
    setProblem(null);
    setIsStarting(true);
    startRecoverySession(link)
      .catch((e: unknown) => setProblem(e instanceof Error ? e.message : strings(authStrings).linkDidNotWork))
      .finally(() => setIsStarting(false));
  }, [url, handledUrl]);

  function finish() {
    setIsRecovering(false);
    setProblem(null);
  }

  async function cancel() {
    // The link may already have signed the person in; going back means signed out again.
    try {
      await signOut();
    } finally {
      finish();
    }
  }

  return (
    <RecoveryContext.Provider
      value={{
        isRecovering: isRecovering || pendingLink !== null,
        isStarting: isStarting || (pendingLink !== null && pendingLink.kind !== "problem"),
        problem: pendingLink?.kind === "problem" ? pendingLink.message : problem,
        finish,
        cancel,
      }}
    >
      {children}
    </RecoveryContext.Provider>
  );
}

// On the web the tokens sit in the address bar: remove them so they don't stay in the
// browser history or end up in a screenshot. The reset screen calls it again (see there).
export function forgetLinkInAddressBar(): void {
  if (IS_WEB && window.location.hash !== "") {
    window.history.replaceState(null, "", window.location.pathname);
  }
}

export function usePasswordRecovery(): RecoveryState {
  const value = useContext(RecoveryContext);
  if (value === null) {
    throw new Error("usePasswordRecovery must be used inside <PasswordRecoveryProvider>.");
  }
  return value;
}
