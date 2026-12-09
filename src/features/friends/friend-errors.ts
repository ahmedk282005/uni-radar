import { INVITE_CODE_ALPHABET, INVITE_CODE_LENGTH, normalizeInviteCode } from "@/features/groups/invite-code";

// Friend codes look exactly like group invite codes (same 6 characters, made by the same
// database function), so the same tidying applies: " r4tn-8k " → "R4TN8K".

export const NO_ONE_WITH_CODE = "Nobody has this friend code. Check it with your friend.";

// Returns a message to show, or null when the code could be valid. Whether someone has it is
// only known after asking the server.
export function validateFriendCode(input: string): string | null {
  const code = normalizeInviteCode(input);
  if (code === "") {
    return "Please enter your friend's code.";
  }
  const usesOnlyAllowedCharacters = [...code].every((char) => INVITE_CODE_ALPHABET.includes(char));
  if (code.length !== INVITE_CODE_LENGTH || !usesOnlyAllowedCharacters) {
    return "Friend codes have 6 letters and digits, e.g. R4TN8K.";
  }
  return null;
}

// Turns the error codes of the friends functions (see the friends migration) into words.
export function friendErrorMessage(code: string | undefined): string {
  switch (code) {
    // Wrong friend codes and wrong group codes share one limit: 10 an hour.
    case "UR429":
      return "Too many wrong codes. Please try again in an hour.";
    case "UR420":
      return "You have 20 friend requests waiting for an answer. Take some back under Groups first.";
    case "UR422":
      return "That's your own friend code. Send it to your friend instead.";
    // answer_friend_request: the request was taken back or has expired.
    case "P0002":
      return "This request isn't open any more.";
    case "42501":
      return "Please sign in again.";
    default:
      return "Something went wrong. Check your connection and try again.";
  }
}
