// Tells open screens that this phone just changed the user's own presence row (status,
// refresh or building), so they load it again.
//
// Realtime alone isn't enough for that: when the app comes back to the foreground, the screens
// reload at once, while automatic detection saves a few seconds later. On Android the live
// connection is often still reconnecting by then, so the change never arrives and the radar
// kept showing the old status or no building until the app was restarted (Dec 9). The writes
// happen in this same JavaScript runtime (also the background tasks while the app is open), so
// a plain listener list reaches the screens without the network.
type Listener = () => void;

const listeners = new Set<Listener>();

// Returns a function that stops listening.
export function onOwnPresenceSaved(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifyOwnPresenceSaved(): void {
  for (const listener of [...listeners]) {
    try {
      listener();
    } catch {
      // One screen's failed reload mustn't stop the others, or the save that called this.
    }
  }
}
