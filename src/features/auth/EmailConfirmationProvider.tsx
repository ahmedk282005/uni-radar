import * as Linking from "expo-linking";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { LinkFromOtherPhoneError, startConfirmedSession } from "./auth-api";
import { forgetLinkInAddressBar } from "./PasswordRecoveryProvider";
import { parseConfirmationLink } from "./recovery-link";
import { strings } from "@/lib/i18n/strings";
import { authStrings } from "./strings";

type ConfirmationState = {
  // True from opening a "confirm your email" link until it signed the person in, or until they
  // leave the problem screen. The root layout then allows only the confirm-email screen:
  // without a screen for the link's path the router would show "Unmatched Route".
  isConfirming: boolean;
  // Signing in with the link's tokens is still running.
  isStarting: boolean;
  // The link worked and the person is signed in; the screen says so until they tap on.
  isConfirmed: boolean;
  // The link confirmed the email, but it was opened on a phone that didn't ask for it (or the
  // app was reinstalled since), so it can't sign in here (#291): the screen asks to sign in.
  isConfirmedElsewhere: boolean;
  // Why the link can't be used (expired, already used, offline).
  problem: string | null;
  finish: () => void;
};

const ConfirmationContext = createContext<ConfirmationState | null>(null);

// Same approach as PasswordRecoveryProvider (see there for the details).
export function EmailConfirmationProvider({ children }: { children: ReactNode }) {
  const url = Linking.useLinkingURL();
  const [isConfirming, setIsConfirming] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [isConfirmedElsewhere, setIsConfirmedElsewhere] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [handledUrl, setHandledUrl] = useState<string | null>(null);

  // Counts in the very first render that sees the link, so the guard is already true when the
  // router opens /confirm-email.
  const pendingLink = url !== null && url !== handledUrl ? parseConfirmationLink(url) : null;

  useEffect(() => {
    if (url === null || url === handledUrl) {
      return;
    }
    const link = parseConfirmationLink(url);
    if (link === null) {
      return;
    }
    setHandledUrl(url);
    forgetLinkInAddressBar();
    setIsConfirming(true);
    if (link.kind === "problem") {
      setProblem(link.message);
      return;
    }
    setProblem(null);
    setIsConfirmed(false);
    setIsConfirmedElsewhere(false);
    setIsStarting(true);
    startConfirmedSession(link)
      // Signed in now. The confirm-email screen shows "Email confirmed" in the app's own style
      // (a system pop-up didn't match it); its button calls finish(), which hands over to the
      // normal screens (group setup or the radar).
      .then(() => setIsConfirmed(true))
      .catch((e: unknown) => {
        if (e instanceof LinkFromOtherPhoneError) {
          setIsConfirmedElsewhere(true);
          return;
        }
        setProblem(e instanceof Error ? e.message : strings(authStrings).linkDidNotWork);
      })
      .finally(() => setIsStarting(false));
  }, [url, handledUrl]);

  function finish() {
    setIsConfirming(false);
    setIsConfirmed(false);
    setIsConfirmedElsewhere(false);
    setProblem(null);
  }

  return (
    <ConfirmationContext.Provider
      value={{
        isConfirming: isConfirming || pendingLink !== null,
        isStarting: isStarting || (pendingLink !== null && pendingLink.kind !== "problem"),
        isConfirmed: isConfirmed && pendingLink === null,
        isConfirmedElsewhere: isConfirmedElsewhere && pendingLink === null,
        problem: pendingLink?.kind === "problem" ? pendingLink.message : problem,
        finish,
      }}
    >
      {children}
    </ConfirmationContext.Provider>
  );
}

export function useEmailConfirmation(): ConfirmationState {
  const value = useContext(ConfirmationContext);
  if (value === null) {
    throw new Error("useEmailConfirmation must be used inside <EmailConfirmationProvider>.");
  }
  return value;
}
