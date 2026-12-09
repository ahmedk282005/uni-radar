import { commonStrings } from "@/lib/i18n/common-strings";
import { strings } from "@/lib/i18n/strings";

import { groupStrings } from "./strings";

// Must match the alphabet in private.generate_invite_code() (groups migration):
// no 0/O and 1/I/L, so codes are easy to read out and type.
export const INVITE_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const INVITE_CODE_LENGTH = 6;
// Same limit as the check constraint on groups.name in the database.
export const MAX_GROUP_NAME_LENGTH = 40;

// Friends copy codes out of chats, so case, spaces and dashes are ignored:
// " k7qx-3m " → "K7QX3M".
export function normalizeInviteCode(input: string): string {
  return input.toUpperCase().replace(/[\s-]/g, "");
}

// Returns a message to show, or null when the code could be valid.
// Whether a group with this code exists is only known after asking the server.
export function validateInviteCode(input: string): string | null {
  const code = normalizeInviteCode(input);
  if (code === "") {
    return strings(groupStrings).enterInviteCode;
  }
  const usesOnlyAllowedCharacters = [...code].every((char) => INVITE_CODE_ALPHABET.includes(char));
  if (code.length !== INVITE_CODE_LENGTH || !usesOnlyAllowedCharacters) {
    return strings(groupStrings).inviteCodeFormat;
  }
  return null;
}

export function validateGroupName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed === "") {
    return strings(groupStrings).enterGroupName;
  }
  if (trimmed.length > MAX_GROUP_NAME_LENGTH) {
    return strings(groupStrings).groupNameTooLong(MAX_GROUP_NAME_LENGTH);
  }
  return null;
}

export function noGroupWithCode(): string {
  return strings(groupStrings).noGroupWithCode;
}

// Turns Postgres error codes from the group functions into messages a user can act on.
export function getGroupErrorMessage(code: string | undefined): string {
  switch (code) {
    // Raised by the first version of join_group for an unknown code (the current one returns
    // no row instead, see joinGroup).
    case "P0002":
      return noGroupWithCode();
    // join_group after 10 wrong codes within an hour.
    case "UR429":
      return strings(groupStrings).tooManyWrongCodes;
    // Check constraint on groups.name.
    case "23514":
      return strings(groupStrings).groupNameLength(MAX_GROUP_NAME_LENGTH);
    // Raised when the caller isn't signed in (e.g. the session expired).
    case "42501":
      return strings(groupStrings).signInAgain;
    default:
      return strings(commonStrings).tryAgainConnection;
  }
}
