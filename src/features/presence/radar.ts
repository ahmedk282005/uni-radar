import type { Group } from "@/features/groups/types";

import { memberFromRow, type MemberQueryRow } from "./member-from-row";
import { getDisplayStatus, getStatusLabel, radarStatusText, visibleNote } from "./status-display";
import type { Member } from "./types";

// One person on the radar, with every group of yours they're in and whether they're your friend
// (#98). Someone who shares two groups with you, or a group and a friendship, is still one person
// and is counted once.
export type RadarMember = Member & { groupIds: number[]; isFriend: boolean };

// "all" = everyone from your groups and your friends; "friends" = only your friends; a number =
// one group's id.
export type RadarFilter = "all" | "friends" | number;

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
      byId.set(row.user_id, { ...member, groupIds: [row.group_id], isFriend: false });
    }
  }
  return [...byId.values()];
}

// Your friends join the people from your groups (#98). `friendIds` are all your friends; `others`
// are the people no group brought in (friends you share no group with, and you when you're in no
// group), with their status. A friend who is also in one of your groups is marked, not added twice.
export function addFriends(members: RadarMember[], friendIds: ReadonlySet<string>, others: Member[]): RadarMember[] {
  const merged = members.map((member) => ({ ...member, isFriend: friendIds.has(member.id) }));
  const known = new Set(merged.map((member) => member.id));
  for (const person of others) {
    if (!known.has(person.id)) {
      known.add(person.id);
      merged.push({ ...person, groupIds: [], isFriend: friendIds.has(person.id) });
    }
  }
  return merged;
}

// The people who come from somewhere other than your groups: friends without a shared group, and
// you if no group brought you in. Their status is loaded with one extra request.
export function idsNotInGroups(members: RadarMember[], friendIds: ReadonlySet<string>, myId: string | null): string[] {
  const known = new Set(members.map((member) => member.id));
  const wanted = myId === null ? [...friendIds] : [myId, ...friendIds];
  return [...new Set(wanted)].filter((id) => !known.has(id));
}

export type RadarView = {
  // You, if your row was loaded (it always is, unless something went wrong).
  me: RadarMember | undefined;
  // Friends at uni in the filter, the latest arrival first: a new arrival shows up on top.
  // Nobody else is on the radar (#72): who is in a group at all is on the Groups tab.
  here: RadarMember[];
  // How many friends are at uni: everyone together, your friends, and per group. You don't count
  // yourself.
  hereCount: { all: number; friends: number; byGroup: Map<number, number> };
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
  const inFilter = (member: RadarMember) =>
    filter === "all" || (filter === "friends" ? member.isFriend : member.groupIds.includes(filter));

  const byGroup = new Map<number, number>();
  for (const group of groups) {
    byGroup.set(group.id, friends.filter((m) => isHere(m) && m.groupIds.includes(group.id)).length);
  }

  return {
    me: members.find((member) => member.id === myId),
    here: friends
      .filter((m) => isHere(m) && inFilter(m))
      .sort((a, b) => b.since.getTime() - a.since.getTime()),
    hereCount: {
      all: friends.filter(isHere).length,
      friends: friends.filter((m) => isHere(m) && m.isFriend).length,
      byGroup,
    },
  };
}

// The headline: the answer first. "Nobody at uni yet" rather than "0 friends at uni".
export function radarHeadline(count: number): string {
  if (count === 0) {
    return "Nobody at uni yet";
  }
  return count === 1 ? "1 friend at uni" : `${count} friends at uni`;
}

// The headline on Everyone (#122): everyone at uni around you, the people you know and the ones you
// don't together. Without strangers it's the usual "3 friends at uni". You don't count yourself.
export function everyoneHeadline(known: number, strangers: number): string {
  if (strangers === 0) {
    return radarHeadline(known);
  }
  const total = known + strangers;
  return total === 1 ? "1 person at uni" : `${total} people at uni`;
}

// A filter that points at a group you've left, or "friends" after your last friend is gone,
// falls back to everyone.
export function validFilter(filter: RadarFilter, groups: Group[], hasFriends: boolean): RadarFilter {
  if (filter === "all") {
    return filter;
  }
  if (filter === "friends") {
    return hasFriends ? filter : "all";
  }
  return groups.some((group) => group.id === filter) ? filter : "all";
}

// The chips under the radar: All · Friends · each group. "Friends" only once you have one (#98).
// None at all with fewer than two to choose from besides "All": a filter with one option is
// clutter.
export function radarFilters(groups: Group[], hasFriends: boolean): RadarFilter[] {
  const narrower: RadarFilter[] = groups.map((group) => group.id);
  if (hasFriends) {
    narrower.unshift("friends");
  }
  return narrower.length < 2 ? [] : ["all", ...narrower];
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
