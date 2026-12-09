import { DOWNLOAD_PAGE_URL } from "./share-invite";
import { normalizeInviteCode, validateInviteCode } from "./invite-code";

// A web page, so a QR code works with any camera: Scan QR code in Campus Radar reads the code
// straight from it, and a phone's own Camera app opens the page (site/app/index.html), which
// shows the code and an "Open in Campus Radar" button (uniradar://?join=…). It was the web
// version's start page until Dec 9, 2026; the address stays so QR codes and invite links already
// shared keep working.
export const INVITE_PAGE_URL = `${DOWNLOAD_PAGE_URL}app/`;
const JOIN_PARAM = "join";

export function inviteLink(inviteCode: string): string {
  return `${INVITE_PAGE_URL}?${JOIN_PARAM}=${encodeURIComponent(normalizeInviteCode(inviteCode))}`;
}

// Reads the invite code from a scanned QR code or an opened link. Accepts our link (the page or
// uniradar://), and a bare code, so a QR made by hand from just "K7QX3M" works too.
// Returns null for anything else, e.g. a random QR code on a poster.
export function inviteCodeFromText(text: string): string | null {
  const trimmed = text.trim();
  // A regex instead of URLSearchParams: React Native's URL support is incomplete.
  const fromLink = /[?&]join=([^&#]*)/.exec(trimmed);
  const candidate = fromLink !== null ? safeDecode(fromLink[1]) : trimmed;
  if (fromLink === null && /[/:?=]/.test(trimmed)) {
    return null;
  }
  return validateInviteCode(candidate) === null ? normalizeInviteCode(candidate) : null;
}

// The same address without its ?join=…, so a reload doesn't ask again.
export function withoutInviteParam(url: string): string {
  return url
    .replace(/([?&])join=[^&#]*&?/, "$1")
    .replace(/[?&](#|$)/, "$1");
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
