import { parseTimestamp } from "@/features/presence/member-from-row";
import { normalizeInviteCode } from "@/features/groups/invite-code";
import { supabase } from "@/lib/supabase";

import { friendErrorMessage } from "./friend-errors";
import { notifyFriendRequest } from "./notify-friend-request";
import type { Friend, FriendRequest, SentRequest } from "./types";
import { commonStrings } from "@/lib/i18n/common-strings";
import { strings } from "@/lib/i18n/strings";
import { friendStrings } from "./strings";

// The friends tables live in the database's private schema, so the app can't read them
// directly: everything goes through the functions of the friends migration (#96), which only
// ever act for the signed-in person.

type FriendRow = { person_id: string; display_name: string; friends_since: string | null };
type RequestRow = {
  person_id: string;
  display_name: string;
  direction: "incoming" | "outgoing";
  sent_at: string;
};
type SentRow = { person_id: string; display_name: string; status: "pending" | "accepted" };


// Your friends, alphabetically.
export async function fetchFriends(): Promise<Friend[]> {
  const { data, error } = await supabase.rpc("my_friends");
  // A set-returning function arrives as a list of rows.
  if (error || !Array.isArray(data)) {
    throw new Error(strings(friendStrings).loadFriendsError);
  }
  return (data as FriendRow[]).map((row) => ({
    id: row.person_id,
    displayName: row.display_name,
    since: row.friends_since === null ? null : parseTimestamp(row.friends_since),
  }));
}

// Open requests either way, newest first.
export async function fetchFriendRequests(): Promise<FriendRequest[]> {
  const { data, error } = await supabase.rpc("my_friend_requests");
  if (error || !Array.isArray(data)) {
    throw new Error(strings(friendStrings).loadFriendsError);
  }
  return (data as RequestRow[]).map((row) => ({
    personId: row.person_id,
    displayName: row.display_name,
    direction: row.direction,
    sentAt: parseTimestamp(row.sent_at),
  }));
}

// Your own friend code, made the first time it's asked for.
export async function fetchMyFriendCode(): Promise<string> {
  const { data, error } = await supabase.rpc("my_friend_code").overrideTypes<string, { merge: false }>();
  if (error || typeof data !== "string") {
    throw new Error(friendErrorMessage(error?.code));
  }
  return data;
}

// A new code; the old one stops working at once (requests sent with it stay).
export async function renewFriendCode(): Promise<string> {
  const { data, error } = await supabase.rpc("renew_friend_code").overrideTypes<string, { merge: false }>();
  if (error || typeof data !== "string") {
    throw new Error(friendErrorMessage(error?.code));
  }
  return data;
}

// Sends a request to whoever owns `code`. Their name is all you learn, and only once it's sent.
export async function sendFriendRequest(code: string): Promise<SentRequest> {
  const { data, error } = await supabase
    .rpc("send_friend_request", { code: normalizeInviteCode(code) })
    // No row = nobody has this code (counted towards the wrong-code limit, like join_group).
    .maybeSingle()
    .overrideTypes<SentRow | null, { merge: false }>();
  if (error) {
    throw new Error(friendErrorMessage(error.code));
  }
  if (data === null) {
    throw new Error(strings(friendStrings).noOneWithCode);
  }
  if (data.status === "pending") {
    // A push notification for them (#99), without waiting: a missed one is no reason to fail
    // the request, and the server decides whether it goes out.
    notifyFriendRequest(data.person_id).catch(() => {});
  }
  return { personId: data.person_id, displayName: data.display_name, status: data.status };
}

// Sends a request to someone you share a group with (tapped in the member list), no code needed.
// The database refuses anyone else. Same answer as sendFriendRequest, with the same push (#99).
export async function sendFriendRequestToMember(personId: string): Promise<SentRequest> {
  const { data, error } = await supabase
    .rpc("send_friend_request_to_member", { person: personId })
    .maybeSingle()
    .overrideTypes<SentRow | null, { merge: false }>();
  if (error) {
    throw new Error(friendErrorMessage(error.code));
  }
  if (data === null) {
    throw new Error(strings(commonStrings).tryAgainConnection);
  }
  if (data.status === "pending") {
    notifyFriendRequest(data.person_id).catch(() => {});
  }
  return { personId: data.person_id, displayName: data.display_name, status: data.status };
}

// Accept, or "Not now" (the sender keeps seeing "Request sent" until it expires).
export async function answerFriendRequest(personId: string, accept: boolean): Promise<void> {
  const { error } = await supabase.rpc("answer_friend_request", { person: personId, accept });
  if (error) {
    throw new Error(friendErrorMessage(error.code));
  }
}

// Ends a friendship, or takes back a request you sent. A request someone sent you counts as
// "Not now" instead (the database decides). Doing it twice is harmless.
export async function removeFriend(personId: string): Promise<void> {
  const { error } = await supabase.rpc("remove_friend", { person: personId });
  if (error) {
    throw new Error(friendErrorMessage(error.code));
  }
}
