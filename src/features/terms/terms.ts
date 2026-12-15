import type { Language } from "@/lib/i18n/language";

// The terms of use (#174) live on the download site (site/terms.html, German in
// site/nutzungsbedingungen.html), next to the privacy policy, so they can be read before sign-up
// and in the store listing. The short version in the app (terms.tsx) says the same in few words.
const SITE = "https://ahmedk282005.github.io/uni-radar/";

// Change this date whenever the terms change in a way people should agree to again: everybody
// is then asked once more on their next app open.
export const TERMS_VERSION = "2026-12-14";

export function termsUrl(language: Language): string {
  return SITE + (language === "de" ? "nutzungsbedingungen.html" : "terms.html");
}

// What a phone remembers: for each account, the version of the terms it accepted.
export type AcceptedTerms = Record<string, string>;

// Anything unreadable counts as "nobody accepted": asking once more is harmless.
export function parseAcceptedTerms(raw: string | null): AcceptedTerms {
  if (raw === null) {
    return {};
  }
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      return {};
    }
    const accepted: AcceptedTerms = {};
    for (const [userId, version] of Object.entries(value)) {
      if (typeof version === "string") {
        accepted[userId] = version;
      }
    }
    return accepted;
  } catch {
    return {};
  }
}

export function withAcceptedTerms(accepted: AcceptedTerms, userId: string, version: string): AcceptedTerms {
  return { ...accepted, [userId]: version };
}

// Signed-in people see the terms screen until they accepted the current version on this phone.
export function needsToAcceptTerms(accepted: AcceptedTerms, userId: string): boolean {
  return accepted[userId] !== TERMS_VERSION;
}

// The server keeps a record too (accept_terms, #174). Phones that agreed before that existed, or
// while offline, tell it on a later open: this says whether the server still has to be told.
export function needsTermsSync(accepted: AcceptedTerms, synced: AcceptedTerms, userId: string): boolean {
  return accepted[userId] === TERMS_VERSION && synced[userId] !== TERMS_VERSION;
}
