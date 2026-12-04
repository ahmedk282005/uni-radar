// Links from Supabase's emails end up in the app as
//   uniradar://reset-password#access_token=…&refresh_token=…&type=recovery   (Android)
//   https://…/uni-radar/app/reset-password#access_token=…                     (web)
// (the same with confirm-email and type=signup for the "confirm your email" link),
// or, when Supabase refused the link (expired, already used), with error parameters instead.
// Parsed by hand: React Native's URL and URLSearchParams don't support everything needed here.

export type EmailLink =
  | { kind: "tokens"; accessToken: string; refreshToken: string }
  | { kind: "problem"; message: string };

// Kept for the reset code, which predates the confirmation link.
export type RecoveryLink = EmailLink;

type LinkSpec = {
  // The last path segment the link must end in, e.g. "reset-password".
  path: string;
  // Supabase's `type` parameter that the tokens must carry.
  types: readonly string[];
  // What to tell the person when the link is unusable.
  expiredMessage: string;
  brokenMessage: string;
};

const RECOVERY: LinkSpec = {
  path: "reset-password",
  types: ["recovery"],
  expiredMessage:
    "This link has expired or was already used. Ask for a new one on the sign-in screen (Forgot password?).",
  brokenMessage: "This link didn't work. Ask for a new one on the sign-in screen (Forgot password?).",
};

const CONFIRMATION: LinkSpec = {
  path: "confirm-email",
  // "signup" for a new account; "email" is what newer Supabase versions send for the same email.
  types: ["signup", "email"],
  expiredMessage:
    "This link has expired or was already used. If you already confirmed, just sign in. Otherwise sign in to get a new link.",
  brokenMessage: "This link didn't work. Sign in to get a new confirmation link.",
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
    return { kind: "problem", message: code === "otp_expired" ? spec.expiredMessage : spec.brokenMessage };
  }
  if (params.access_token && params.refresh_token && spec.types.includes(params.type ?? "")) {
    return { kind: "tokens", accessToken: params.access_token, refreshToken: params.refresh_token };
  }
  // Opened the path without a usable link (e.g. typed by hand, or a cut-off link).
  return { kind: "problem", message: spec.brokenMessage };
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
