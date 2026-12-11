import { strings } from "@/lib/i18n/strings";
import { IS_WEB } from "@/lib/platform";

import { guideStrings } from "./guide-strings";

export type HowItWorksSection = { title: string; text: string };

// The "How Campus Radar works" page (Settings → Help & info): everything the tips and the intro say, to
// read again later. The words are in guide-strings.ts.
export function howItWorks(): HowItWorksSection[] {
  const s = strings(guideStrings);
  return [
    { title: s.whoTitle, text: s.whoText },
    { title: s.everyoneTitle, text: s.everyoneText },
    { title: s.statusTitle, text: IS_WEB ? s.statusTextWeb : s.statusText },
    { title: s.notesTitle, text: s.notesText },
    { title: s.plansTitle, text: s.plansText },
    { title: s.eventsTitle, text: s.eventsText },
    { title: s.mensaTitle, text: s.mensaText },
    { title: s.groupsTitle, text: s.groupsText },
    { title: s.privacyTitle, text: IS_WEB ? s.privacyTextWeb : s.privacyText },
  ];
}
