// Quick pings (#26): the choices and what the app says after sending. Pure, so it can be tested.
// The server words the notification itself (supabase/functions/_shared/messages.ts) and only
// accepts these kinds.

export type PingKind = "wave" | "coffee" | "mensa" | "study";

export const PING_CHOICES: readonly { kind: PingKind; emoji: string; label: string }[] = [
  { kind: "wave", emoji: "👋", label: "Wave" },
  { kind: "coffee", emoji: "☕", label: "Coffee?" },
  { kind: "mensa", emoji: "🍽️", label: "Mensa?" },
  { kind: "study", emoji: "📚", label: "Study together?" },
];

// What the server answered (supabase/functions/ping).
export type PingResult = "ok" | "not_friends" | "not_here" | "too_soon" | "too_many";

export function isPingResult(value: unknown): value is PingResult {
  return value === "ok" || value === "not_friends" || value === "not_here" || value === "too_soon" || value === "too_many";
}

// The line in the sheet after sending. `sent` = phones that got it; 0 means their notifications
// are off. No pronouns: names only.
export function pingOutcome(result: PingResult, sent: number, name: string): { text: string; isSent: boolean } {
  switch (result) {
    case "ok":
      return sent > 0
        ? { text: `Sent. ${name} gets a notification.`, isSent: true }
        : { text: `${name} has notifications off, so this ping won't arrive.`, isSent: false };
    case "too_soon":
      return { text: `You pinged ${name} a moment ago. Try again in a few minutes.`, isSent: false };
    case "too_many":
      return { text: "That's a lot of pings for one hour. Try again later.", isSent: false };
    case "not_here":
      return { text: `${name} isn't at uni any more.`, isSent: false };
    case "not_friends":
      return { text: `You're no longer in a group with ${name}.`, isSent: false };
  }
}
