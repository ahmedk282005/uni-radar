import type { Language } from "@/lib/i18n/language";

// The privacy policy (#156) lives on the download page (site/privacy.html, German in
// site/datenschutz.html), so it can change without an app update and is readable before sign-up.
const SITE = "https://ahmedk282005.github.io/uni-radar/";

export function privacyPolicyUrl(language: Language): string {
  return SITE + (language === "de" ? "datenschutz.html" : "privacy.html");
}
