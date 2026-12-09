import { isSameDay } from "@/lib/time";

import type { Friend, FriendRequest } from "./types";

// Who gets past the start screen (#97): anyone with a group, a friend, or an open request either
// way. A couple needs no "group of two", someone who just sent a request sees on the radar who
// they're waiting for, and someone who got one can answer it there.
export function hasSomeoneToSee(groupCount: number, friends: Friend[], requests: FriendRequest[]): boolean {
  return groupCount > 0 || friends.length > 0 || requests.length > 0;
}

export function incomingRequests(requests: FriendRequest[]): FriendRequest[] {
  return requests.filter((request) => request.direction === "incoming");
}

export function outgoingRequests(requests: FriendRequest[]): FriendRequest[] {
  return requests.filter((request) => request.direction === "outgoing");
}

// "Lena", "Lena and Tom", "Lena, Tom and 2 more": who you sent a request to, for the radar.
export function namesList(names: string[]): string {
  if (names.length <= 1) {
    return names[0] ?? "";
  }
  if (names.length === 2) {
    return `${names[0]} and ${names[1]}`;
  }
  return `${names[0]}, ${names[1]} and ${names.length - 2} more`;
}

// After a request is answered or taken back, until the next load from the server confirms it.
export function withoutRequest(requests: FriendRequest[], personId: string): FriendRequest[] {
  return requests.filter((request) => request.personId !== personId);
}

// Adds (or keeps) a friend in alphabetical order, like my_friends() returns them.
export function withFriend(friends: Friend[], friend: Friend): Friend[] {
  return [...friends.filter((f) => f.id !== friend.id), friend].sort((a, b) =>
    a.displayName.toLowerCase().localeCompare(b.displayName.toLowerCase()),
  );
}

// "today" or "8.12." (day.month., the German way, like the rest of the app's dates).
export function dayText(at: Date, now: Date): string {
  return isSameDay(at, now) ? "today" : `${at.getDate()}.${at.getMonth() + 1}.`;
}
