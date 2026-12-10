// "Look around first" on the start screen (#268): who on this phone chose to use the app before
// joining a group or adding a friend. Pure helpers, so the rules are unit-tested; the storage
// itself is in look-around-store.ts.

// The stored value: a JSON list of user ids. Anything unreadable counts as "nobody chose it":
// showing the start screen once more is harmless.
export function parseLookedAround(raw: string | null): string[] {
  if (raw === null) {
    return [];
  }
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function withLookedAround(list: readonly string[], userId: string): string[] {
  return list.includes(userId) ? [...list] : [...list, userId];
}

type StartInput = {
  // A group, a friend or an open friend request (see hasSomeoneToSee).
  hasPeople: boolean;
  lookedAround: readonly string[];
  userId: string;
};

// The start screen is a first step, not a wall: people who come alone (a flyer, a group chat)
// can still use Everyone, the map, the Mensa and events. It shows until someone has people or
// has tapped "Look around first" once on this phone.
export function shouldShowStartScreen({ hasPeople, lookedAround, userId }: StartInput): boolean {
  return !hasPeople && !lookedAround.includes(userId);
}
