import { strings } from "@/lib/i18n/strings";

import { authStrings } from "./strings";

// Links from Supabase's emails end up in the app as
//   uniradar://reset-password?code=…   (PKCE, since #291: a one-time code, useless on its own)
//   uniradar://reset-password#access_token=…&refresh_token=…&type=recovery   (older emails)
//   https://…/uni-radar/app/reset-password#access_token=…                     (web)
// (the same with confirm-email and type=signup for the "confirm your email" link),
// or, when Supabase refused the link (expired, already used), with error parameters instead.
// The code only turns into a login together with the secret this phone kept when it asked for
// the email (supabase-js stores it), so an app that intercepts the link gets nothing (#291).
// The token form stays readable for emails that older app versions asked for.
// Parsed by hand: React Native's URL and URLSearchParams don't support everything needed here.

export type EmailLink =
  | { kind: "code"; code: string }
  | { kind: "tokens"; accessToken: string; refreshToken: string }
  | { kind: "problem"; message: string };

// Supabase's PKCE codes are UUIDs; anything with other characters wasn't made by Supabase.
const PKCE_CODE = /^[A-Za-z0-9-]{8,128}$/;

// Kept for the reset code, which predates the confirmation link.
export type RecoveryLink = EmailLink;

type LinkSpec = {
  // The last path segment the link must end in, e.g. "reset-password".
  path: string;
  // Supabase's `type` parameter that the tokens must carry.
  types: readonly string[];
  // What to tell the person when the link is unusable.
  // Functions, so the text is in the language of the moment the link is opened.
  expiredMessage: () => string;
  brokenMessage: () => string;
};

const RECOVERY: LinkSpec = {
  path: "reset-password",
  types: ["recovery"],
  expiredMessage: () => strings(authStrings).resetLinkExpired,
  brokenMessage: () => strings(authStrings).resetLinkBroken,
};

const CONFIRMATION: LinkSpec = {
  path: "confirm-email",
  // "signup" for a new account; "email" is what newer Supabase versions send for the same email.
  types: ["signup", "email"],
  expiredMessage: () => strings(authStrings).confirmLinkExpired,
  brokenMessage: () => strings(authStrings).confirmLinkBroken,
};

function isLinkTo(url: string, path: string): boolean {
  // Everything before ? or # ends in "/<path>" (in "uniradar://reset-password" it's the host
  // part, on the web the last path segment).
  const beforeParams = url.split(/[?#]/)[0];
  return new RegExp(`/${path}/?$`).test(beforeParams);
}

export function isRecoveryUrl(url: string): boolean {
  return isLinkTo(url, RECOVERY.path);
}

// null when the URL isn't a reset link at all (e.g. the app was just opened normally).
export function parseRecoveryLink(url: string): EmailLink | null {
  return parseLink(url, RECOVERY);
}

// null when the URL isn't a "confirm your email" link.
export function parseConfirmationLink(url: string): EmailLink | null {
  return parseLink(url, CONFIRMATION);
}

function parseLink(url: string, spec: LinkSpec): EmailLink | null {
  if (!isLinkTo(url, spec.path)) {
    return null;
  }
  const [beforeHash, hash = ""] = splitOnce(url, "#");
  const query = splitOnce(beforeHash, "?")[1] ?? "";
  // Supabase puts errors in the query or the fragment, depending on where it failed.
  const params = { ...parseParams(query), ...parseParams(hash) };

  if (params.error !== undefined || params.error_code !== undefined) {
    const code = params.error_code ?? params.error;
    return { kind: "problem", message: code === "otp_expired" ? spec.expiredMessage() : spec.brokenMessage() };
  }
  if (params.code !== undefined) {
    return PKCE_CODE.test(params.code) ? { kind: "code", code: params.code } : { kind: "problem", message: spec.brokenMessage() };
  }
  if (params.access_token && params.refresh_token && spec.types.includes(params.type ?? "")) {
    return { kind: "tokens", accessToken: params.access_token, refreshToken: params.refresh_token };
  }
  // Opened the path without a usable link (e.g. typed by hand, or a cut-off link).
  return { kind: "problem", message: spec.brokenMessage() };
}

function splitOnce(text: string, separator: string): [string, string | undefined] {
  const index = text.indexOf(separator);
  return index === -1 ? [text, undefined] : [text.slice(0, index), text.slice(index + 1)];
}

function parseParams(text: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const pair of text.split("&")) {
    if (pair === "") {
      continue;
    }
    const [key, value = ""] = splitOnce(pair, "=");
    result[decode(key)] = decode(value ?? "");
  }
  return result;
}

function decode(text: string): string {
  try {
    return decodeURIComponent(text.replace(/\+/g, " "));
  } catch {
    return text;
  }
}
