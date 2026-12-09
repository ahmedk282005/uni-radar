import { strings } from "@/lib/i18n/strings";

import { notificationStrings } from "./strings";

// "Tell me when X arrives" (#25): the pure parts, kept apart from Supabase so they can be tested.

// The bell next to a friend on the group page:
//  "on"          you get a notification when they arrive
//  "off"         they allow it, you haven't asked
//  "not-allowed" they haven't turned on "Tell friends when I arrive"
export type BellState = "on" | "off" | "not-allowed";

export function bellState(friendAllows: boolean, isFollowing: boolean): BellState {
  if (!friendAllows) {
    return "not-allowed";
  }
  return isFollowing ? "on" : "off";
}

// What the bell says to screen readers and what a tap on a "not allowed" bell explains.
export function bellLabel(state: BellState, name: string): string {
  const s = strings(notificationStrings);
  switch (state) {
    case "on":
      return s.bellOn(name);
    case "off":
      return s.bellOff(name);
    case "not-allowed":
      return s.bellNotAllowed(name);
  }
}

// "Lena", "Lena and Jonas", "Lena, Jonas and Mia".
function joinNames(names: string[]): string {
  if (names.length <= 1) {
    return names.join("");
  }
  return `${names.slice(0, -1).join(", ")} ${strings(notificationStrings).and} ${names[names.length - 1]}`;
}

// The line under "Tell friends when I arrive" in Settings: who follows you, so allowing it never
// means being watched without knowing by whom. Nothing while it's off: how it works is behind
// the row's ⓘ (#117).
export function sharingCaption(isAllowed: boolean, followerNames: string[]): string | null {
  if (!isAllowed) {
    return null;
  }
  if (followerNames.length === 0) {
    return strings(notificationStrings).nobodyFollows;
  }
  const sorted = [...followerNames].sort((a, b) => a.localeCompare(b));
  return strings(notificationStrings).followsYou(joinNames(sorted), sorted.length);
}
