// Quick pings (#26): the choices and what the app says after sending. Pure, so it can be tested.
// The server words the notification itself (supabase/functions/_shared/messages.ts) and only
// accepts these kinds.

import { strings } from "@/lib/i18n/strings";

import { pingStrings } from "./strings";

export type PingKind = "wave" | "coffee" | "mensa" | "study";

// Their words come from pingStrings.label.
export const PING_CHOICES: readonly { kind: PingKind; emoji: string }[] = [
  { kind: "wave", emoji: "👋" },
  { kind: "coffee", emoji: "☕" },
  { kind: "mensa", emoji: "🍽️" },
  { kind: "study", emoji: "📚" },
];

// What the server answered (supabase/functions/ping).
export type PingResult = "ok" | "not_friends" | "not_here" | "too_soon" | "too_many";

export function isPingResult(value: unknown): value is PingResult {
  return value === "ok" || value === "not_friends" || value === "not_here" || value === "too_soon" || value === "too_many";
}

// The line in the sheet after sending. `sent` = phones that got it; 0 means their notifications
// are off. No pronouns: names only.
export function pingOutcome(result: PingResult, sent: number, name: string): { text: string; isSent: boolean } {
  const s = strings(pingStrings);
  switch (result) {
    case "ok":
      return sent > 0 ? { text: s.sent(name), isSent: true } : { text: s.notificationsOff(name), isSent: false };
    case "too_soon":
      return { text: s.tooSoon(name), isSent: false };
    case "too_many":
      return { text: s.tooMany, isSent: false };
    case "not_here":
      return { text: s.notHere(name), isSent: false };
    case "not_friends":
      return { text: s.notFriends(name), isSent: false };
  }
}
