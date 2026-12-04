import type { Group } from "./types";

// Replaces one group in the list (after a rename or a new invite code), keeping the order.
export function replaceGroup(groups: Group[], changed: Group): Group[] {
  return groups.map((group) => (group.id === changed.id ? changed : group));
}
