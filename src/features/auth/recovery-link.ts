// The password-reset link from the email ends up in the app as
//   uniradar://reset-password#access_token=…&refresh_token=…&type=recovery   (Android)
//   https://…/uni-radar/app/reset-password#access_token=…                     (web)
// or, when Supabase refused it (expired, already used), with error parameters instead.
// Parsed by hand: React Native's URL and URLSearchParams don't support everything needed here.

export type RecoveryLink =
  | { kind: "tokens"; accessToken: string; refreshToken: string }
  | { kind: "problem"; message: string };

// Everything before ? or # ends in "/reset-password" (in "uniradar://reset-password" it's the
// host part, on the web the last path segment).
export function isRecoveryUrl(url: string): boolean {
  const beforeParams = url.split(/[?#]/)[0];
  return /\/reset-password\/?$/.test(beforeParams);
}

// null when the URL isn't a reset link at all (e.g. the app was just opened normally).
export function parseRecoveryLink(url: string): RecoveryLink | null {
  if (!isRecoveryUrl(url)) {
    return null;
  }
  const [beforeHash, hash = ""] = splitOnce(url, "#");
  const query = splitOnce(beforeHash, "?")[1] ?? "";
  // Supabase puts errors in the query or the fragment, depending on where it failed.
  const params = { ...parseParams(query), ...parseParams(hash) };

  if (params.error !== undefined || params.error_code !== undefined) {
    return { kind: "problem", message: problemMessage(params.error_code ?? params.error) };
  }
  if (params.access_token && params.refresh_token && params.type === "recovery") {
    return { kind: "tokens", accessToken: params.access_token, refreshToken: params.refresh_token };
  }
  // Opened the path without a usable link (e.g. typed by hand, or a cut-off link).
  return { kind: "problem", message: problemMessage(undefined) };
}

function problemMessage(code: string | undefined): string {
  if (code === "otp_expired") {
    return "This link has expired or was already used. Ask for a new one on the sign-in screen (Forgot password?).";
  }
  return "This link didn't work. Ask for a new one on the sign-in screen (Forgot password?).";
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
