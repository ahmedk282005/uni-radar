import { DOWNLOAD_PAGE_URL } from "./share-invite";
import { normalizeInviteCode, validateInviteCode } from "./invite-code";

// The web version, so a QR code works for everyone: an iPhone's Camera app opens it in the
// browser, and Android scans it inside the app. A query parameter on the start page instead of
// a /join route: every screen in the app is behind a sign-in guard, and the start page is the
// one address that always opens, signed in or not.
export const WEB_APP_URL = `${DOWNLOAD_PAGE_URL}app/`;
const JOIN_PARAM = "join";

export function inviteLink(inviteCode: string): string {
  return `${WEB_APP_URL}?${JOIN_PARAM}=${encodeURIComponent(normalizeInviteCode(inviteCode))}`;
}

// Reads the invite code from a scanned QR code or an opened link. Accepts our link (web or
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
