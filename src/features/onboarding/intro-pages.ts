import type { SymbolViewProps } from "expo-symbols";

import { strings } from "@/lib/i18n/strings";
import { ALWAYS_ALLOW, IS_WEB } from "@/lib/platform";

import { onboardingStrings } from "./strings";

export type IntroPage = {
  icon: SymbolViewProps["name"];
  title: string;
  text: string;
};

// The welcome pages, in order. A function so the texts are in the current language; the wording
// itself is in strings.ts.
export function introPages(): IntroPage[] {
  const s = strings(onboardingStrings);
  return [
  {
    icon: { ios: "dot.radiowaves.left.and.right", android: "radar" },
    title: s.introWhoTitle,
    text: s.introWhoText,
  },
  {
    icon: { ios: "lock.shield", android: "shield_lock" },
    title: s.introPrivacyTitle,
    text: s.introPrivacyText,
  },
  {
    icon: { ios: "location.circle", android: "where_to_vote" },
    title: s.introAutoTitle,
    text: IS_WEB ? s.introAutoTextWeb : s.introAutoText(ALWAYS_ALLOW),
  },
  ];
}
