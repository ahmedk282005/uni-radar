import "@/lib/install-local-storage";

import { useSyncExternalStore } from "react";

import { isTuneLink, MAX_KEPT_MESSAGES, MAX_SEEN_IDS, type TuneMessage } from "./tune-feed";

// The TUNE feed lives on this phone only (owner's choice, #333): its link works like a password
// (anyone with it can read the student's exam messages), so it never goes to our server and is
// never logged. Signing out or deleting the account removes it (sign-out-here.ts), so the next
// person on this phone never gets this student's notifications.
const TUNE_KEY = "uni-radar.wallet.tune-messages";

// Why the last check didn't work: no connection (or TUNE was down), or TUNE answered with
// something that isn't the feed (the link was renewed in TUNE, so the old one stopped working).
export type CheckProblem = "offline" | "refused";

export type StoredTune = {
  // Whose feed it is: another account signed in on this phone never sees it.
  userId: string;
  url: string;
  // "Notify me about new messages" (on when the feed is added).
  notify: boolean;
  messages: TuneMessage[];
  // Messages already notified about (or already there when the feed was added).
  seenIds: string[];
  // The last check that worked, and the last try (ms): a phone without signal shouldn't ask TUNE
  // again every minute.
  checkedAt: number;
  triedAt: number;
  problem: CheckProblem | null;
};

function isMessage(value: unknown): value is TuneMessage {
  if (typeof value !== "object" || value === null) return false;
  const m = value as Record<string, unknown>;
  return (
    typeof m.id === "string" &&
    typeof m.title === "string" &&
    (m.link === null || typeof m.link === "string") &&
    (m.at === null || typeof m.at === "number")
  );
}

// The saved text → the feed, or null if there's none or it's unreadable (then it's as if no
// feed was added; the student adds it again).
export function parseStoredTune(text: string | null): StoredTune | null {
  if (text === null) return null;
  try {
    const value = JSON.parse(text) as Record<string, unknown>;
    if (
      typeof value.userId !== "string" ||
      typeof value.url !== "string" ||
      !isTuneLink(value.url) ||
      typeof value.notify !== "boolean" ||
      !Array.isArray(value.messages) ||
      !Array.isArray(value.seenIds) ||
      typeof value.checkedAt !== "number" ||
      typeof value.triedAt !== "number"
    ) {
      return null;
    }
    const problem = value.problem === "offline" || value.problem === "refused" ? value.problem : null;
    return {
      userId: value.userId,
      url: value.url,
      notify: value.notify,
      messages: value.messages.filter(isMessage).slice(0, MAX_KEPT_MESSAGES),
      seenIds: value.seenIds.filter((id): id is string => typeof id === "string").slice(0, MAX_SEEN_IDS),
      checkedAt: value.checkedAt,
      triedAt: value.triedAt,
      problem,
    };
  } catch {
    return null;
  }
}

// Kept in memory too, so the Wallet redraws when a check (in the app or in the background while
// the app is open) saves new messages.
let current: StoredTune | null | undefined;
const listeners = new Set<() => void>();

function read(): StoredTune | null {
  if (current === undefined) {
    current = parseStoredTune(localStorage.getItem(TUNE_KEY));
  }
  return current;
}

export function loadTune(): StoredTune | null {
  return read();
}

export function saveTune(next: StoredTune | null): void {
  current = next;
  if (next === null) {
    localStorage.removeItem(TUNE_KEY);
  } else {
    localStorage.setItem(TUNE_KEY, JSON.stringify(next));
  }
  listeners.forEach((listener) => listener());
}

// Reads the phone's storage again: a background check that ran while the app's screens were
// closed may have saved newer messages.
export function reloadTune(): void {
  current = undefined;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// The feed of the signed-in account, or null.
export function useStoredTune(userId: string): StoredTune | null {
  const stored = useSyncExternalStore(subscribe, read, read);
  return stored !== null && stored.userId === userId ? stored : null;
}
