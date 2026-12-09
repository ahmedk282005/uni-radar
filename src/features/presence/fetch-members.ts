import { fetchFriends } from "@/features/friends/friends-api";
import { strings } from "@/lib/i18n/strings";
import { supabase } from "@/lib/supabase";

import { memberFromRow, type MemberQueryRow } from "./member-from-row";
import { addFriends, idsNotInGroups, mergeMemberships, type MembershipRow, type RadarMember } from "./radar";
import { presenceStrings } from "./strings";
import type { Member } from "./types";

// Everyone in the group with their name and current status, in one request.
// RLS does the security work: it only returns members of groups the caller is in,
// and only their profiles/presence (see the groups migration).
export async function fetchMembers(groupId: number): Promise<Member[]> {
  const { data, error } = await supabase
    .from("group_members")
    // Nested select: follow the foreign keys group_members → profiles → presence.
    .select("user_id, profiles(display_name, presence(status, building, status_since, updated_at))")
    .eq("group_id", groupId)
    .overrideTypes<MemberQueryRow[], { merge: false }>();

  if (error || data === null) {
    throw new Error(strings(presenceStrings).loadGroupError);
  }

  const members: Member[] = [];
  for (const row of data) {
    const member = memberFromRow(row);
    if (member !== null) {
      members.push(member);
    }
  }
  return members;
}

// People by id with their name and current status, in one request: friends for the Groups tab's
// Friends list (#97), or yourself. RLS only returns people you may see (yourself, people who
// share a group with you, your friends); anyone else is simply missing from the result.
export async function fetchPeople(ids: string[]): Promise<Member[]> {
  if (ids.length === 0) {
    return [];
  }
  const { data, error } = await supabase
    .from("profiles")
    .select("id, display_name, presence(status, building, status_since, updated_at, note, note_set_at, free_until)")
    .in("id", ids)
    .overrideTypes<PersonRow[], { merge: false }>();

  if (error || data === null) {
    throw new Error(strings(presenceStrings).loadFriendsError);
  }
  const people: Member[] = [];
  for (const row of data) {
    const member = memberFromRow({
      user_id: row.id,
      profiles: { display_name: row.display_name, presence: row.presence },
    });
    if (member !== null) {
      people.push(member);
    }
  }
  return people;
}

// A row of fetchPeople's query: a profile with its presence (one-to-one, so an object).
type PersonRow = {
  id: string;
  display_name: string;
  presence: NonNullable<MemberQueryRow["profiles"]>["presence"];
};

// Everyone on the radar: the people from all the given groups and your friends (#98), each person
// once (see radar.ts). Groups and friends are asked for together; friends you share no group with,
// and you when you're in no group (only friends or requests, #97), need one more request for their
// status, so the radar still has you in the middle.
export async function fetchRadarMembers(groupIds: number[], myId: string | null = null): Promise<RadarMember[]> {
  const [memberships, friends] = await Promise.all([fetchMemberships(groupIds), fetchFriends()]);
  const friendIds = new Set(friends.map((friend) => friend.id));
  const fromGroups = mergeMemberships(memberships);
  const others = await fetchPeople(idsNotInGroups(fromGroups, friendIds, myId));
  return addFriends(fromGroups, friendIds, others);
}

async function fetchMemberships(groupIds: number[]): Promise<MembershipRow[]> {
  if (groupIds.length === 0) {
    return [];
  }
  const { data, error } = await supabase
    .from("group_members")
    .select(
      "group_id, user_id, profiles(display_name, presence(status, building, status_since, updated_at, note, note_set_at, free_until))",
    )
    .in("group_id", groupIds)
    .overrideTypes<MembershipRow[], { merge: false }>();

  if (error || data === null) {
    throw new Error(strings(presenceStrings).loadFriendsError);
  }
  return data;
}
