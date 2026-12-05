// "Tell me when X arrives" (#25): the pure parts, kept apart from Supabase so they can be tested.

// The bell next to a friend on the group page:
//  "on"          you get a notification when they arrive
//  "off"         they allow it, you haven't asked
//  "not-allowed" they haven't turned on "Tell friends when I arrive"
export type BellState = "on" | "off" | "not-allowed";

export function bellState(friendAllows: boolean, isFollowing: boolean): BellState {
  if (!friendAllows) {
    return "not-allowed";
  }
  return isFollowing ? "on" : "off";
}

// What the bell says to screen readers and what a tap on a "not allowed" bell explains.
export function bellLabel(state: BellState, name: string): string {
  switch (state) {
    case "on":
      return `You'll hear when ${name} arrives. Tap to stop.`;
    case "off":
      return `Tell me when ${name} arrives`;
    case "not-allowed":
      return `${name} hasn't allowed arrival notifications`;
  }
}

// "Lena", "Lena and Jonas", "Lena, Jonas and Mia".
function joinNames(names: string[]): string {
  if (names.length <= 1) {
    return names.join("");
  }
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

// The line under "Tell friends when I arrive" in Settings. Says who follows you, so allowing it
// never means being watched without knowing by whom.
export function sharingCaption(isAllowed: boolean, followerNames: string[]): string {
  if (!isAllowed) {
    return "Friends in your groups can then ask for a notification when you get to uni. Only that you arrived, never where.";
  }
  if (followerNames.length === 0) {
    return "On. Nobody has asked yet: friends tap the bell next to your name on a group's page.";
  }
  const sorted = [...followerNames].sort((a, b) => a.localeCompare(b));
  const verb = sorted.length === 1 ? "gets" : "get";
  return `On. ${joinNames(sorted)} ${verb} a notification when you arrive. Only that you arrived, never where.`;
}
