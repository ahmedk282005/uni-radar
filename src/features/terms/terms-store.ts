import "@/lib/install-local-storage";

import { useSyncExternalStore } from "react";

import { parseAcceptedTerms, TERMS_VERSION, withAcceptedTerms, type AcceptedTerms } from "./terms";

// Kept after signing out, like the intro and the tips. Per account, so a second account on the
// same phone is asked too. The phone is the record: no server change was needed for this (#174),
// and a reinstall or a new phone asks once more, which is harmless.
const KEY = "uni-radar.accepted-terms";

const listeners = new Set<() => void>();
// Cached so useSyncExternalStore gets the same object until it really changes.
let cached: AcceptedTerms | null = null;

function read(): AcceptedTerms {
  if (cached === null) {
    cached = parseAcceptedTerms(localStorage.getItem(KEY));
  }
  return cached;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function rememberTermsAccepted(userId: string): void {
  cached = withAcceptedTerms(read(), userId, TERMS_VERSION);
  localStorage.setItem(KEY, JSON.stringify(cached));
  // The root layout listens, so the terms screen gives way to the app at once.
  listeners.forEach((listener) => listener());
}

export function useAcceptedTerms(): AcceptedTerms {
  return useSyncExternalStore(subscribe, read, read);
}

// Which acceptances the server has confirmed. Kept apart from the acceptance itself so a failed
// call (offline, or the database not updated yet) is simply tried again on the next open.
const SYNCED_KEY = "uni-radar.accepted-terms-synced";

export function readSyncedTerms(): AcceptedTerms {
  return parseAcceptedTerms(localStorage.getItem(SYNCED_KEY));
}

export function rememberTermsSynced(userId: string, version: string): void {
  localStorage.setItem(SYNCED_KEY, JSON.stringify(withAcceptedTerms(readSyncedTerms(), userId, version)));
}
