import type { RadarMember } from "@/features/presence/radar";
import { getDisplayStatus } from "@/features/presence/status-display";
import { strings } from "@/lib/i18n/strings";

import { groupStrings } from "./strings";

// How many faces the card shows before "+3": enough to recognise the group, small enough to fit
// next to the name on a narrow phone.
export const MAX_FACES = 4;

export type GroupSummary = {
  // The faces on the card: friends at uni first (latest arrival first), then everyone else
  // alphabetically, you last. At most MAX_FACES.
  faces: RadarMember[];
  // Everyone in the group beyond the faces, for "+3".
  moreCount: number;
  // Friends at uni right now; you don't count yourself (same rule as the radar).
  hereCount: number;
  memberCount: number;
};

// One group card's numbers, worked out from the radar's member list so the Groups tab needs no
// extra query. `now` is a parameter for the 12 h "unknown" rule.
export function summarizeGroup(
  members: RadarMember[],
  groupId: number,
  myId: string | null,
  now: Date,
): GroupSummary {
  const inGroup = members.filter((member) => member.groupIds.includes(groupId));
  const isHere = (member: RadarMember) => getDisplayStatus(member, now) === "at_uni";
  const friends = inGroup.filter((member) => member.id !== myId);
  const here = friends.filter(isHere).sort((a, b) => b.since.getTime() - a.since.getTime());
  const away = friends.filter((m) => !isHere(m)).sort((a, b) => a.displayName.localeCompare(b.displayName));
  const me = inGroup.filter((member) => member.id === myId);
  const ordered = [...here, ...away, ...me];

  return {
    faces: ordered.slice(0, MAX_FACES),
    moreCount: Math.max(0, ordered.length - MAX_FACES),
    hereCount: here.length,
    memberCount: inGroup.length,
  };
}

// "2 here now" · "Nobody here right now" · "Just you so far" (a new group, waiting for friends).
export function groupHereLabel(summary: GroupSummary): string {
  if (summary.memberCount <= 1) {
    return strings(groupStrings).justYouInvite;
  }
  if (summary.hereCount === 0) {
    return strings(groupStrings).nobodyAtUni;
  }
  return strings(groupStrings).atUniNow(summary.hereCount);
}
