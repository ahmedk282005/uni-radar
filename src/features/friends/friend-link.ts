import { normalizeInviteCode, validateInviteCode } from "@/features/groups/invite-code";
import { inviteCodeFromText, INVITE_PAGE_URL } from "@/features/groups/invite-link";
import { DOWNLOAD_PAGE_URL } from "@/features/groups/share-invite";
import { strings } from "@/lib/i18n/strings";
import { friendStrings } from "./strings";

// Friend links work like group invite links (#65): the invite page (site/app/index.html) with a
// query parameter, `?friend=` instead of `?join=`. Scan QR code in Campus Radar reads the code from
// it; a phone's Camera app or a tapped link opens the page, whose "Open in Campus Radar" button
// hands `uniradar://?friend=…` to the app.
const FRIEND_PARAM = "friend";

export function friendLink(code: string): string {
  return `${INVITE_PAGE_URL}?${FRIEND_PARAM}=${encodeURIComponent(normalizeInviteCode(code))}`;
}

// The code from an opened friend link, or null. Unlike group invites, a bare code doesn't count
// here: an address that opens the app is never just a code.
export function friendCodeFromLink(text: string): string | null {
  // A regex instead of URLSearchParams: React Native's URL support is incomplete.
  const match = /[?&]friend=([^&#]*)/.exec(text.trim());
  if (match === null) {
    return null;
  }
  const code = safeDecode(match[1]);
  return validateInviteCode(code) === null ? normalizeInviteCode(code) : null;
}

// The same address without its ?friend=…, so a reload doesn't ask again.
export function withoutFriendParam(url: string): string {
  return url.replace(/([?&])friend=[^&#]*&?/, "$1").replace(/[?&](#|$)/, "$1");
}

// What a scanned QR code holds: a friend's code, a group invite, or a bare code that could be
// either (a QR made by hand). The scanner uses this to tell the two apart (#97).
export type ScannedCode = { kind: "friend" | "group" | "either"; code: string };

export function readScannedCode(text: string): ScannedCode | null {
  const friendCode = friendCodeFromLink(text);
  if (friendCode !== null) {
    return { kind: "friend", code: friendCode };
  }
  const groupCode = inviteCodeFromText(text);
  if (groupCode === null) {
    return null;
  }
  return { kind: /[?&]join=/.test(text) ? "group" : "either", code: groupCode };
}

// The message behind "Share link": the link for anyone (it opens the invite page), the code for
// someone who already has the app, and where to get it.
export function friendShareMessage(code: string): string {
  return [
    strings(friendStrings).inviteLine1(friendLink(code)),
    strings(friendStrings).inviteLine2(normalizeInviteCode(code)),
    strings(friendStrings).inviteLine3(DOWNLOAD_PAGE_URL),
  ].join("\n");
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
