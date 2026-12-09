import { getDisplayStatus, getStatusLabel } from "@/features/presence/status-display";
import { presenceStrings } from "@/features/presence/strings";
import type { Member } from "@/features/presence/types";
import { strings } from "@/lib/i18n/strings";

// The group page's member list: you first, so you can find yourself at once, then everyone else
// alphabetically. Unlike the radar, status doesn't change the order: this list answers "who is
// in this group", and people jumping around as they arrive would make that harder to read.
// Returns a new array, because React relies on state never being changed in place.
export function orderGroupMembers(members: Member[], myId: string | null): Member[] {
  return [...members].sort((a, b) => {
    const aIsMe = a.id === myId;
    const bIsMe = b.id === myId;
    if (aIsMe !== bIsMe) {
      return aIsMe ? -1 : 1;
    }
    return a.displayName.localeCompare(b.displayName);
  });
}

// The short line under each name: "At uni since 09:12 · near building K", "Not at uni",
// "Hidden" (ghost mode) or "No signal" (the 12 h rule in docs/SPEC.md, same word as on the radar).
export function memberStatusText(member: Member, now: Date): string {
  if (getDisplayStatus(member, now) === "unknown") {
    return strings(presenceStrings).noSignal;
  }
  return getStatusLabel(member, now);
}
