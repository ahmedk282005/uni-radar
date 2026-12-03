import type { Group } from "./types";

// The group to show: the one picked last time if the user is still in it, otherwise the oldest.
export function pickSelectedGroup(groups: Group[], storedId: number | null): Group | null {
  return groups.find((group) => group.id === storedId) ?? groups[0] ?? null;
}

// Replaces one group in the list (after a rename or a new invite code), keeping the order.
export function replaceGroup(groups: Group[], changed: Group): Group[] {
  return groups.map((group) => (group.id === changed.id ? changed : group));
}
