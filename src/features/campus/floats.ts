import { isEveryoneAvatar, type EveryoneAvatar } from "@/features/everyone/avatars";

// "I'm here" floats on the "Campus right now" card: tap the button and your Everyone avatar floats
// up on every phone watching the radar, like reactions on a live stream. Pure logic here (what a
// float message looks like, how taps are bundled, where floats start); the live channel is in
// floats-api.ts and the drawing in FloatingAvatars.tsx.
//
// Who may send and listen is decided by the database (supabase/migrations/…_campus_floats.sql):
// anyone signed in listens, only people at uni in Everyone send. A float carries nothing but an
// avatar and a number of taps (privacy rule 6), and nothing is stored anywhere.

// The Realtime channel and the name of its one kind of message.
export const FLOATS_CHANNEL = "campus:floats";
export const FLOAT_EVENT = "float";

// A phone sends at most one message every SEND_EVERY_MS, bundling up to MAX_TAPS_PER_MESSAGE taps.
// Taps beyond that in the same moment are dropped rather than queued, so spamming the button can
// never build a backlog: at most 12.5 floats a second leave a phone, however fast it's tapped.
export const SEND_EVERY_MS = 400;
export const MAX_TAPS_PER_MESSAGE = 5;

// Every phone draws at most this many floats at once; anything beyond is skipped, so a flood from
// many people (or a broken client) stays smooth.
export const MAX_FLOATS_ON_SCREEN = 24;

// How long one float takes to rise and fade, and the gap between floats from one message.
export const FLOAT_MS = 2200;
export const STAGGER_MS = 90;

export type FloatMessage = { avatar: EveryoneAvatar; taps: number };

// A message from the channel, or null if it isn't a valid float. Only avatars from the fixed list
// get through (so nobody can make other phones show text), and the taps are kept within limits.
export function parseFloatMessage(payload: unknown): FloatMessage | null {
  if (typeof payload !== "object" || payload === null) {
    return null;
  }
  const { avatar, taps } = payload as { avatar?: unknown; taps?: unknown };
  if (!isEveryoneAvatar(avatar) || typeof taps !== "number" || !Number.isFinite(taps)) {
    return null;
  }
  const whole = Math.floor(taps);
  if (whole < 1) {
    return null;
  }
  return { avatar, taps: Math.min(whole, MAX_TAPS_PER_MESSAGE) };
}

export type FloatItem = {
  key: number;
  avatar: string;
  // Where it starts, from the left edge (0) to the right edge (1) of the float area.
  x: number;
  // How far it sways sideways while rising, in points (negative = left).
  sway: number;
  delayMs: number;
};

// The floats for one message, staggered so a bundle of taps looks like a stream, and cut down so
// no more than MAX_FLOATS_ON_SCREEN are ever on screen. `random` returns 0 ≤ n < 1.
export function makeFloats(
  message: FloatMessage,
  onScreen: number,
  firstKey: number,
  random: () => number = Math.random,
): FloatItem[] {
  const room = Math.max(0, MAX_FLOATS_ON_SCREEN - onScreen);
  const count = Math.min(message.taps, room);
  const floats: FloatItem[] = [];
  for (let i = 0; i < count; i++) {
    floats.push({
      key: firstKey + i,
      avatar: message.avatar,
      // Mostly towards the right, where the button is, but spread so they don't stack.
      x: 0.35 + random() * 0.6,
      sway: (random() - 0.5) * 40,
      delayMs: i * STAGGER_MS,
    });
  }
  return floats;
}

// Bundles fast taps into few messages: the first tap goes out at once, and taps during the next
// SEND_EVERY_MS go out together at its end (at most MAX_TAPS_PER_MESSAGE). The clock and the timer
// are passed in, so tests can run it without waiting.
export class TapBatcher {
  private pending = 0;
  private lastSentAt = Number.NEGATIVE_INFINITY;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly send: (taps: number) => void,
    private readonly now: () => number = Date.now,
    // Wrapped, not passed as is: a browser's setTimeout called as `this.schedule(...)` throws
    // "Illegal invocation" (it must be called on window).
    private readonly schedule: (run: () => void, ms: number) => ReturnType<typeof setTimeout> = (run, ms) =>
      setTimeout(run, ms),
    private readonly cancel: (timer: ReturnType<typeof setTimeout>) => void = (timer) => clearTimeout(timer),
  ) {}

  // Returns whether this tap will be sent (false = dropped, the bundle was full).
  tap(): boolean {
    if (this.pending >= MAX_TAPS_PER_MESSAGE) {
      return false;
    }
    this.pending += 1;
    if (this.timer !== null) {
      return true;
    }
    const waited = this.now() - this.lastSentAt;
    if (waited >= SEND_EVERY_MS) {
      this.flush();
    } else {
      this.timer = this.schedule(() => {
        this.timer = null;
        this.flush();
      }, SEND_EVERY_MS - waited);
    }
    return true;
  }

  // Stops the timer, e.g. when the screen goes away; unsent taps are dropped.
  stop(): void {
    if (this.timer !== null) {
      this.cancel(this.timer);
      this.timer = null;
    }
    this.pending = 0;
  }

  private flush(): void {
    if (this.pending === 0) {
      return;
    }
    const taps = this.pending;
    this.pending = 0;
    this.lastSentAt = this.now();
    this.send(taps);
  }
}
