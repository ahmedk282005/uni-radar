import type { InfoText } from "@/components/ui/InfoButton";
import { strings } from "@/lib/i18n/strings";

import { campusStrings } from "./strings";

// The campus number (#100): how many Campus Radar users are at TUHH right now, counted by the
// database (supabase/migrations/…_campus_count.sql). The exact number, also when it's small
// (the owner's pick); nobody is ever named.
export type CampusCount = number;

// The card's words: `amount` is the big part ("37"), null when there is nobody.
export type CampusCountText = { amount: string | null; line: string };

// What `rpc("campus_count")` returns: a whole number, 0 or more. Anything else (an older or
// newer server, a broken answer) gives null, so the card shows an error instead of a wrong number.
export function parseCampusCount(data: unknown): CampusCount | null {
  return typeof data === "number" && Number.isInteger(data) && data >= 0 ? data : null;
}

export function campusCountText(count: CampusCount): CampusCountText {
  const s = strings(campusStrings);
  if (count === 0) {
    return { amount: null, line: s.nobodyOnCampusYet };
  }
  return { amount: String(count), line: s.usersAtTuhh(count) };
}

// One sentence for screen readers, e.g. "Campus right now: 37 Campus Radar users at TUHH".
export function campusCountLabel(count: CampusCount): string {
  const { amount, line } = campusCountText(count);
  return strings(campusStrings).campusRightNowLabel(amount === null ? line : `${amount} ${line}`);
}

// Behind the ⓘ on the radar card and next to the Settings switch (#117: explanations go there,
// not under the card).
export function campusNumberInfo(): InfoText {
  const s = strings(campusStrings);
  return { title: s.infoTitle, text: [s.info1, s.info2, s.info3, s.info4, s.info5] };
}
