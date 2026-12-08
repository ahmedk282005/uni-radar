import type { Group } from "@/features/groups/types";

import { memberFromRow, type MemberQueryRow } from "./member-from-row";
import { getDisplayStatus, getStatusLabel, radarStatusText, visibleNote } from "./status-display";
import type { Member } from "./types";

// One person on the radar, with every group of yours they're in. Someone who shares two groups
// with you is still one person and is counted once.
export type RadarMember = Member & { groupIds: number[] };

// "all" = everyone from all your groups; a number = one group's id.
export type RadarFilter = "all" | number;

// One row of the radar query: a membership plus the member's profile and presence.
export type MembershipRow = MemberQueryRow & { group_id: number };

// Memberships → people. Keeps the order of first appearance; groups the same person is in are
// collected on their one entry.
export function mergeMemberships(rows: MembershipRow[]): RadarMember[] {
  const byId = new Map<string, RadarMember>();
  for (const row of rows) {
    const existing = byId.get(row.user_id);
    if (existing !== undefined) {
      if (!existing.groupIds.includes(row.group_id)) {
        existing.groupIds.push(row.group_id);
      }
      continue;
    }
    const member = memberFromRow(row);
    if (member !== null) {
      byId.set(row.user_id, { ...member, groupIds: [row.group_id] });
    }
  }
  return [...byId.values()];
}

export type RadarView = {
  // You, if your row was loaded (it always is, unless something went wrong).
  me: RadarMember | undefined;
  // Friends at uni in the filter, the latest arrival first: a new arrival shows up on top.
  // Nobody else is on the radar (#72): who is in a group at all is on the Groups tab.
  here: RadarMember[];
  // How many friends are at uni: everyone together, and per group. You don't count yourself.
  hereCount: { all: number; byGroup: Map<number, number> };
};

// Everything the radar screen shows, worked out in one place so it can be tested without a
// phone. `now` is a parameter for the 12 h "unknown" rule.
export function buildRadarView(
  members: RadarMember[],
  groups: Group[],
  filter: RadarFilter,
  myId: string | null,
  now: Date,
): RadarView {
  const friends = members.filter((member) => member.id !== myId);
  const isHere = (member: RadarMember) => getDisplayStatus(member, now) === "at_uni";
  const inFilter = (member: RadarMember) => filter === "all" || member.groupIds.includes(filter);

  const byGroup = new Map<number, number>();
  for (const group of groups) {
    byGroup.set(group.id, friends.filter((m) => isHere(m) && m.groupIds.includes(group.id)).length);
  }

  return {
    me: members.find((member) => member.id === myId),
    here: friends
      .filter((m) => isHere(m) && inFilter(m))
      .sort((a, b) => b.since.getTime() - a.since.getTime()),
    hereCount: { all: friends.filter(isHere).length, byGroup },
  };
}

// The headline: the answer first. "Nobody at uni yet" rather than "0 friends at uni".
export function radarHeadline(count: number): string {
  if (count === 0) {
    return "Nobody at uni yet";
  }
  return count === 1 ? "1 friend at uni" : `${count} friends at uni`;
}

// A filter that points at a group you've left falls back to everyone.
export function validFilter(filter: RadarFilter, groups: Group[]): RadarFilter {
  return filter === "all" || groups.some((group) => group.id === filter) ? filter : "all";
}

// The one small line about you under the radar's headline (#74): your note if you set one,
// otherwise your status, as briefly as your friends' rows (#127). The hint after it comes from
// myRadarHint.
export function myRadarLine(me: Member, now: Date): string {
  const status = getDisplayStatus(me, now);
  if (status === "hidden") {
    return "Ghost mode: nobody sees you";
  }
  const note = visibleNote(me, now);
  if (note !== null) {
    return `You: “${note}”`;
  }
  if (status === "unknown") {
    return "You: no update for 12 hours";
  }
  const label = status === "at_uni" ? radarStatusText(me) : getStatusLabel(me, now);
  return `You: ${label.charAt(0).toLowerCase()}${label.slice(1)}`;
}

// The tappable hint after that line. At uni without a note it invites one (#83), since notes are
// only written from your status sheet; otherwise it says how to change your status.
export function myRadarHint(me: Member, now: Date): string {
  const canAddNote = getDisplayStatus(me, now) === "at_uni" && visibleNote(me, now) === null;
  return canAddNote ? "tap to add a note" : "tap your circle to change";
}
