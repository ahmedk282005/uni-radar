// "Tell me when X arrives" (#25): reading and changing who allows it and who follows whom.
// RLS (supabase/migrations/…_arrival_alerts.sql) only shows your own follows and your followers.
import { supabase } from "@/lib/supabase";
import { strings } from "@/lib/i18n/strings";
import { notificationStrings } from "./strings";


// For the bells on a group page: whose arrivals you may follow (they allow it and haven't kept
// you out; the server never says which), and whom you follow.
export async function fetchBells(myId: string): Promise<{ allows: Set<string>; following: Set<string> }> {
  const [allowed, follows] = await Promise.all([
    supabase.rpc("people_i_may_follow"),
    supabase
      .from("arrival_alerts")
      .select("friend_id")
      .eq("follower_id", myId)
      .overrideTypes<{ friend_id: string }[], { merge: false }>(),
  ]);
  if (allowed.error || allowed.data === null || follows.error || follows.data === null) {
    throw new Error(strings(notificationStrings).loadArrivalsError);
  }
  // A list of ids (the function returns a set of uuids).
  const ids: unknown = allowed.data;
  const allows = new Set(Array.isArray(ids) ? ids.filter((id): id is string => typeof id === "string") : []);
  return { allows, following: new Set(follows.data.map((f) => f.friend_id)) };
}

export async function setBell(friendId: string, wanted: boolean): Promise<void> {
  const { error } = await supabase.rpc("set_arrival_alert", { friend: friendId, wanted });
  if (error?.code === "42501") {
    throw new Error(strings(notificationStrings).notAllowedAnyMore);
  }
  if (error) {
    throw new Error(strings(notificationStrings).saveError);
  }
}

// For Settings: whether you allow it, and the names of the friends who follow you.
export async function fetchMySharing(myId: string): Promise<{ isAllowed: boolean; followerNames: string[] }> {
  const [profile, followers] = await Promise.all([
    supabase
      .from("profiles")
      .select("arrival_alerts_allowed")
      .eq("id", myId)
      .single<{ arrival_alerts_allowed: boolean }>(),
    supabase
      .from("arrival_alerts")
      // Two links to profiles (follower and friend): `!follower_id` picks the follower's name.
      .select("follower_id, profiles!follower_id(display_name)")
      .eq("friend_id", myId)
      .overrideTypes<{ follower_id: string; profiles: { display_name: string } | null }[], { merge: false }>(),
  ]);
  if (profile.error || followers.error || followers.data === null) {
    throw new Error(strings(notificationStrings).loadArrivalsError);
  }
  return {
    isAllowed: profile.data.arrival_alerts_allowed,
    // No name: someone who no longer shares a group with you (they aren't told either).
    followerNames: followers.data.flatMap((f) => (f.profiles === null ? [] : [f.profiles.display_name])),
  };
}

// Settings → "Who may follow you": everyone in your groups and your friends (#98), each once,
// whether they follow you and whether you keep them out.
export type SharingPerson = { id: string; name: string; isFollowing: boolean; isBlocked: boolean };

export async function fetchSharingPeople(myId: string): Promise<SharingPerson[]> {
  const [members, friends, followers, blocks] = await Promise.all([
    supabase
      .from("group_members")
      .select("user_id, profiles(display_name)")
      .neq("user_id", myId)
      .overrideTypes<{ user_id: string; profiles: { display_name: string } | null }[], { merge: false }>(),
    supabase.rpc("my_friends"),
    supabase
      .from("arrival_alerts")
      .select("follower_id")
      .eq("friend_id", myId)
      .overrideTypes<{ follower_id: string }[], { merge: false }>(),
    supabase
      .from("arrival_alert_blocks")
      .select("blocked_id")
      .eq("owner_id", myId)
      .overrideTypes<{ blocked_id: string }[], { merge: false }>(),
  ]);
  if (
    members.error ||
    members.data === null ||
    friends.error ||
    friends.data === null ||
    followers.error ||
    followers.data === null ||
    blocks.error ||
    blocks.data === null
  ) {
    throw new Error(strings(notificationStrings).loadArrivalsError);
  }
  const following = new Set(followers.data.map((f) => f.follower_id));
  const blocked = new Set(blocks.data.map((b) => b.blocked_id));
  const people = new Map<string, SharingPerson>();
  const add = (id: string, name: string) => {
    if (!people.has(id)) {
      people.set(id, { id, name, isFollowing: following.has(id), isBlocked: blocked.has(id) });
    }
  };
  for (const row of members.data) {
    if (row.profiles !== null) {
      add(row.user_id, row.profiles.display_name);
    }
  }
  // my_friends returns a set of rows (#96); supabase-js can't type a function's rows by itself.
  const friendRows: { person_id: string; display_name: string }[] = friends.data;
  for (const friend of friendRows) {
    add(friend.person_id, friend.display_name);
  }
  return [...people.values()].sort((a, b) => a.name.localeCompare(b.name));
}

// Keeping someone out also ends their follow at once (on the server).
export async function setBlocked(personId: string, isBlocked: boolean): Promise<void> {
  const { error } = await supabase.rpc("set_arrival_block", { person: personId, blocked: isBlocked });
  if (error) {
    throw new Error(strings(notificationStrings).saveError);
  }
}

export async function setMySharing(myId: string, isAllowed: boolean): Promise<void> {
  const { error } = await supabase.from("profiles").update({ arrival_alerts_allowed: isAllowed }).eq("id", myId);
  if (error) {
    throw new Error(strings(notificationStrings).saveError);
  }
}

// After your status was saved as "at uni": friends who asked hear about it. The server decides
// whether it was an arrival at all and sends each one once. Never throws, and gives up after
// `timeoutMs`, because it also runs in background tasks with only seconds to spare.
export async function notifyArrival(timeoutMs: number): Promise<void> {
  try {
    await supabase.functions.invoke("arrival-notify", { method: "POST", timeout: timeoutMs });
  } catch {
    // Offline or slow: the arrival is simply not announced.
  }
}
