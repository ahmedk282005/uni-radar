import "@/lib/install-local-storage";

import { useSyncExternalStore } from "react";

import { parseLookedAround, withLookedAround } from "./look-around";

// Kept after signing out, like the intro and the tips. Per account, so a second account on the
// same phone still sees the start screen. A reinstall shows it once more.
const KEY = "uni-radar.looked-around";

const listeners = new Set<() => void>();
// Cached so useSyncExternalStore gets the same list until it really changes.
let cached: string[] | null = null;

function read(): string[] {
  if (cached === null) {
    cached = parseLookedAround(localStorage.getItem(KEY));
  }
  return cached;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function rememberLookedAround(userId: string): void {
  cached = withLookedAround(read(), userId);
  localStorage.setItem(KEY, JSON.stringify(cached));
  // The root layout listens, so the start screen gives way to the tabs at once.
  listeners.forEach((listener) => listener());
}

export function useLookedAround(): readonly string[] {
  return useSyncExternalStore(subscribe, read, read);
}
