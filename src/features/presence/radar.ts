import type { Group } from "@/features/groups/types";
import { strings } from "@/lib/i18n/strings";
import { formatTime } from "@/lib/time";

import { memberFromRow, type MemberQueryRow } from "./member-from-row";
import { getDisplayStatus, getStatusLabel, radarStatusText, visibleFreeUntil, visibleNote } from "./status-display";
import { presenceStrings } from "./strings";
import type { Member } from "./types";

// One person on the radar, with every group of yours they're in and whether they're your friend
// (#98). Someone who shares two groups with you, or a group and a friendship, is still one person
// and is counted once.
export type RadarMember = Member & { groupIds: number[]; isFriend: boolean };

// The radar's filters, from wide to close (#126, owner's pick): "everyone" = everyone at uni at
// TUHH (your groups and friends by name, everyone else as avatars, #122); "friends" = only your
// mutual friends; "groups" = everyone from your groups; a number = one of your groups.
export type RadarFilter = "everyone" | "friends" | "groups" | number;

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
  // How many people you know are at uni: all of them, your friends, everyone from your groups, and
  // per group. You don't count yourself; people you don't know are added on Everyone (#122).
  hereCount: { all: number; friends: number; groups: number; byGroup: Map<number, number> };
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
  const inFilter = (member: RadarMember) => {
    if (filter === "everyone") {
      return true;
    }
    if (filter === "friends") {
      return member.isFriend;
    }
    return filter === "groups" ? member.groupIds.length > 0 : member.groupIds.includes(filter);
  };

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
      groups: friends.filter((m) => isHere(m) && m.groupIds.length > 0).length,
      byGroup,
    },
  };
}

// The headline: the answer first. "Nobody at uni yet" rather than "0 friends at uni".
export function radarHeadline(count: number): string {
  const s = strings(presenceStrings);
  return count === 0 ? s.nobodyAtUniYet : s.friendsAtUni(count);
}

// The headline on Everyone (#122): everyone at uni around you, the people you know and the ones you
// don't together. Without strangers it's the usual "3 friends at uni". You don't count yourself.
export function everyoneHeadline(known: number, strangers: number): string {
  if (strangers === 0) {
    return radarHeadline(known);
  }
  return strings(presenceStrings).peopleAtUni(known + strangers);
}

// A filter that points at a group you've left falls back to all your groups. The three main chips
// always stay, even when empty: "My groups" without a group and "Friends" without a friend say
// how to get one (#126).
export function validFilter(filter: RadarFilter, groups: Group[]): RadarFilter {
  if (filter === "everyone" || filter === "friends" || filter === "groups") {
    return filter;
  }
  return groups.some((group) => group.id === filter) ? filter : "groups";
}

// The chips under the radar (#126): always Everyone · Friends · My groups, from wide to close, so
// they mean the same for everyone and an empty one can say how to fill it.
export const RADAR_FILTERS = ["everyone", "friends", "groups"] as const;

// Which of the three chips is selected: one group's chip counts as "My groups".
export function mainFilter(filter: RadarFilter): (typeof RADAR_FILTERS)[number] {
  return typeof filter === "number" ? "groups" : filter;
}

// The second row under "My groups" (#126): "All groups" and one chip per group, only with two or
// more groups (with one, "My groups" already is that group).
export function groupFilters(filter: RadarFilter, groups: Group[]): RadarFilter[] {
  if (mainFilter(filter) !== "groups" || groups.length < 2) {
    return [];
  }
  return ["groups", ...groups.map((group) => group.id)];
}

// The headline for each filter: the answer first. Everyone counts the people you don't know too
// (#122); one group says just "2 at uni", since its name is right there in the chip.
export function filterHeadline(filter: RadarFilter, known: number, strangers: number): string {
  if (filter === "everyone") {
    return everyoneHeadline(known, strangers);
  }
  return typeof filter === "number" ? strings(presenceStrings).countAtUni(known) : radarHeadline(known);
}

// The one small line about you under the radar's headline (#74): that you're free (#221), else
// your note if you set one, otherwise your status, as briefly as your friends' rows (#127). The hint after it comes from
// myRadarHint.
export function myRadarLine(me: Member, now: Date): string {
  const s = strings(presenceStrings);
  const status = getDisplayStatus(me, now);
  if (status === "hidden") {
    return s.ghostNobodySees;
  }
  const freeUntil = visibleFreeUntil(me, now);
  if (freeUntil !== null) {
    return s.youFree(formatTime(freeUntil));
  }
  const note = visibleNote(me, now);
  if (note !== null) {
    return s.youNote(note);
  }
  if (status === "unknown") {
    return s.youNoUpdate;
  }
  const label = status === "at_uni" ? radarStatusText(me) : getStatusLabel(me, now);
  return s.youStatus(label);
}

// The tappable hint after that line. At uni without a note it invites one (#83), since notes are
// only written from your status sheet; otherwise it says how to change your status.
export function myRadarHint(me: Member, now: Date): string {
  const canAddNote = getDisplayStatus(me, now) === "at_uni" && visibleNote(me, now) === null;
  const s = strings(presenceStrings);
  return canAddNote ? s.tapToAddNote : s.tapToChange;
}
