import { supabase } from "@/lib/supabase";

import { memberFromRow, type MemberQueryRow } from "./member-from-row";
import { mergeMemberships, type MembershipRow, type RadarMember } from "./radar";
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
    throw new Error("Couldn't load your group. Check your connection and try again.");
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
    .select("id, display_name, presence(status, building, status_since, updated_at, note, note_set_at)")
    .in("id", ids)
    .overrideTypes<PersonRow[], { merge: false }>();

  if (error || data === null) {
    throw new Error("Couldn't load your friends. Check your connection and try again.");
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

// Everyone from all the given groups, in one request, each person once (see radar.ts).
// In no group (only friends or friend requests, #97), it's just you, so the radar still has you
// in the middle and your status can be changed.
export async function fetchRadarMembers(groupIds: number[], myId: string | null = null): Promise<RadarMember[]> {
  if (groupIds.length === 0) {
    if (myId === null) {
      return [];
    }
    const me = await fetchPeople([myId]);
    return me.map((member) => ({ ...member, groupIds: [] }));
  }
  const { data, error } = await supabase
    .from("group_members")
    .select(
      "group_id, user_id, profiles(display_name, presence(status, building, status_since, updated_at, note, note_set_at))",
    )
    .in("group_id", groupIds)
    .overrideTypes<MembershipRow[], { merge: false }>();

  if (error || data === null) {
    throw new Error("Couldn't load your friends. Check your connection and try again.");
  }
  return mergeMemberships(data);
}
