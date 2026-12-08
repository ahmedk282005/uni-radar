import { parseUsualDays } from "@/features/usual-days/usual-days";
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
    .select("user_id, profiles(display_name, usual_days, presence(status, building, status_since, updated_at))")
    .eq("group_id", groupId)
    .overrideTypes<MemberQueryRow[], { merge: false }>();

  if (error || data === null) {
    throw new Error("Couldn't load your group. Check your connection and try again.");
  }

  const members: Member[] = [];
  for (const row of data) {
    const member = memberFromRow(row);
    if (member !== null) {
      // Usual uni days (#120) only show on the group page, so they're added here, not in memberFromRow.
      members.push({ ...member, usualDays: parseUsualDays(row.profiles?.usual_days) });
    }
  }
  return members;
}

// Everyone from all the given groups, in one request, each person once (see radar.ts).
export async function fetchRadarMembers(groupIds: number[]): Promise<RadarMember[]> {
  if (groupIds.length === 0) {
    return [];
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
