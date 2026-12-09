import { strings } from "@/lib/i18n/strings";
import { supabase } from "@/lib/supabase";

import { getGroupErrorMessage, noGroupWithCode, normalizeInviteCode } from "./invite-code";
import { groupStrings } from "./strings";
import type { Group } from "./types";

// The columns we read from public.groups, named as in the database.
type GroupRow = {
  id: number;
  name: string;
  invite_code: string;
};

// The one place where database names become app names.
function toGroup(row: GroupRow): Group {
  return { id: row.id, name: row.name, inviteCode: row.invite_code };
}


// All groups the user is in, oldest first. RLS only returns groups the user is a member of.
export async function fetchMyGroups(): Promise<Group[]> {
  const { data, error } = await supabase
    .from("groups")
    .select("id, name, invite_code")
    .order("created_at", { ascending: true })
    .overrideTypes<GroupRow[], { merge: false }>();

  if (error || data === null) {
    throw new Error(strings(groupStrings).loadGroupsError);
  }
  return data.map(toGroup);
}

// Calls the create_group database function: creates the group with a fresh invite
// code and adds the caller as its first member.
export async function createGroup(name: string): Promise<Group> {
  const { data, error } = await supabase
    .rpc("create_group", { group_name: name.trim() })
    // The function returns exactly one group row.
    .single()
    .overrideTypes<GroupRow, { merge: false }>();

  // No data without an error shouldn't happen, but is treated as a failure, not a crash.
  if (error || data === null) {
    throw new Error(getGroupErrorMessage(error?.code));
  }
  return toGroup(data);
}

// Calls the join_group database function with the code as the user typed it, tidied up.
export async function joinGroup(code: string): Promise<Group> {
  const { data, error } = await supabase
    .rpc("join_group", { code: normalizeInviteCode(code) })
    // No row means no group has this code (it's counted towards the wrong-code limit).
    .maybeSingle()
    .overrideTypes<GroupRow | null, { merge: false }>();

  if (error) {
    throw new Error(getGroupErrorMessage(error.code));
  }
  if (data === null) {
    throw new Error(noGroupWithCode());
  }
  return toGroup(data);
}

// rename_group, new_invite_code and leave_group raise P0002 for a group the caller isn't in.
// The app only offers them for the user's own groups, so it was left on another phone.
function manageErrorMessage(code: string | undefined): string {
  return code === "P0002" ? strings(groupStrings).noLongerInGroup : getGroupErrorMessage(code);
}

export async function renameGroup(groupId: number, name: string): Promise<Group> {
  const { data, error } = await supabase
    .rpc("rename_group", { target_group_id: groupId, new_name: name.trim() })
    .single()
    .overrideTypes<GroupRow, { merge: false }>();

  if (error || data === null) {
    throw new Error(manageErrorMessage(error?.code));
  }
  return toGroup(data);
}

// A fresh invite code; the old one stops working at once.
export async function newInviteCode(groupId: number): Promise<Group> {
  const { data, error } = await supabase
    .rpc("new_invite_code", { target_group_id: groupId })
    .single()
    .overrideTypes<GroupRow, { merge: false }>();

  if (error || data === null) {
    throw new Error(manageErrorMessage(error?.code));
  }
  return toGroup(data);
}

// Leaves the group; the last one to leave deletes it.
export async function leaveGroup(groupId: number): Promise<void> {
  const { error } = await supabase.rpc("leave_group", { target_group_id: groupId });
  if (error) {
    throw new Error(manageErrorMessage(error.code));
  }
}
