import { INVITE_CODE_ALPHABET, INVITE_CODE_LENGTH, normalizeInviteCode } from "@/features/groups/invite-code";
import { strings } from "@/lib/i18n/strings";
import { friendStrings } from "./strings";
import { commonStrings } from "@/lib/i18n/common-strings";

// Friend codes look exactly like group invite codes (same 6 characters, made by the same
// database function), so the same tidying applies: " r4tn-8k " → "R4TN8K".


// Returns a message to show, or null when the code could be valid. Whether someone has it is
// only known after asking the server.
export function validateFriendCode(input: string): string | null {
  const code = normalizeInviteCode(input);
  if (code === "") {
    return strings(friendStrings).enterCode;
  }
  const usesOnlyAllowedCharacters = [...code].every((char) => INVITE_CODE_ALPHABET.includes(char));
  if (code.length !== INVITE_CODE_LENGTH || !usesOnlyAllowedCharacters) {
    return strings(friendStrings).codeFormat;
  }
  return null;
}

// Turns the error codes of the friends functions (see the friends migration) into words.
export function friendErrorMessage(code: string | undefined): string {
  switch (code) {
    // Wrong friend codes and wrong group codes share one limit: 10 an hour.
    case "UR429":
      return strings(friendStrings).tooManyWrongCodes;
    case "UR420":
      return strings(friendStrings).tooManyRequests;
    case "UR422":
      return strings(friendStrings).ownCode;
    // send_friend_request_to_member: not someone from one of your groups.
    case "UR423":
      return strings(friendStrings).notInYourGroup;
    // answer_friend_request: the request was taken back or has expired.
    case "P0002":
      return strings(friendStrings).requestNotOpen;
    case "42501":
      return strings(friendStrings).signInAgain;
    default:
      return strings(commonStrings).tryAgainConnection;
  }
}
