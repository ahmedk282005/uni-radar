import type { InfoText } from "@/components/ui/InfoButton";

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
  if (count === 0) {
    return { amount: null, line: "Nobody on campus yet" };
  }
  return { amount: String(count), line: count === 1 ? "Campus Radar user at TUHH" : "Campus Radar users at TUHH" };
}

// One sentence for screen readers, e.g. "Campus right now: 37 Campus Radar users at TUHH".
export function campusCountLabel(count: CampusCount): string {
  const { amount, line } = campusCountText(count);
  return `Campus right now: ${amount === null ? line : `${amount} ${line}`}`;
}

// Behind the ⓘ on the radar card and next to the Settings switch (#117: explanations go there,
// not under the card).
export const CAMPUS_NUMBER_INFO: InfoText = {
  title: "Campus number",
  text: [
    "How many people using Campus Radar are at TUHH right now, not just your friends.",
    "Nobody is named, and ghost mode is never counted.",
    "To leave yourself out, turn off “Show me in Everyone” in Settings → Privacy.",
  ],
};
