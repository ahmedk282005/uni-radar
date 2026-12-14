import { useEffect } from "react";

import { sendTermsAccepted } from "./terms-api";
import { needsTermsSync, TERMS_VERSION } from "./terms";
import { readSyncedTerms, rememberTermsSynced, useAcceptedTerms } from "./terms-store";

// Tells the server that this account agreed to the terms (#174), once per version. Runs after
// "I agree" and on every open for phones that agreed earlier and haven't told the server yet.
// A failure (offline, or the database not updated yet) is ignored: the next open tries again.
export function useTermsSync(userId: string | null): void {
  const accepted = useAcceptedTerms();

  useEffect(() => {
    if (userId === null || !needsTermsSync(accepted, readSyncedTerms(), userId)) {
      return;
    }
    sendTermsAccepted(TERMS_VERSION)
      .then(() => rememberTermsSynced(userId, TERMS_VERSION))
      .catch(() => undefined);
  }, [accepted, userId]);
}
