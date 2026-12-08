import type { InfoText } from "@/components/ui/InfoButton";

// The campus number (#100): how many Uni Radar users are at TUHH right now. The database rounds
// it (supabase/migrations/…_campus_count.sql), so the app only ever gets "nobody", "a few" or a
// number of 5 or more, never the exact small number.
export type CampusCount = { kind: "none" } | { kind: "few" } | { kind: "number"; people: number };

// The card's words: `amount` is the big part ("37", "A few"), null when there is nobody.
export type CampusCountText = { amount: string | null; line: string };

// Below this the database answers "a few" (the same rule as in the migration).
export const SMALLEST_SHOWN_NUMBER = 5;

// What `rpc("campus_count")` returns: a list with one row `{ bucket, people }`. Anything else
// (an older or newer server, a broken answer) gives null, so the card shows an error instead of
// a wrong number.
export function parseCampusCount(data: unknown): CampusCount | null {
  const row: unknown = Array.isArray(data) ? data[0] : data;
  if (typeof row !== "object" || row === null || !("bucket" in row)) {
    return null;
  }
  const { bucket } = row;
  const people = "people" in row ? row.people : null;
  if (bucket === "none") {
    return { kind: "none" };
  }
  if (bucket === "few") {
    return { kind: "few" };
  }
  if (bucket === "number" && typeof people === "number" && Number.isInteger(people) && people >= SMALLEST_SHOWN_NUMBER) {
    return { kind: "number", people };
  }
  return null;
}

export function campusCountText(count: CampusCount): CampusCountText {
  switch (count.kind) {
    case "none":
      return { amount: null, line: "Nobody on campus yet" };
    case "few":
      return { amount: "A few", line: "Uni Radar users at TUHH" };
    case "number":
      return { amount: String(count.people), line: "Uni Radar users at TUHH" };
  }
}

// One sentence for screen readers, e.g. "Campus right now: 37 Uni Radar users at TUHH".
export function campusCountLabel(count: CampusCount): string {
  const { amount, line } = campusCountText(count);
  return `Campus right now: ${amount === null ? line : `${amount} ${line}`}`;
}

// Behind the ⓘ on the radar card and next to the Settings switch (#117: explanations go there,
// not under the card).
export const CAMPUS_NUMBER_INFO: InfoText = {
  title: "Campus number",
  text: [
    "How many people using Uni Radar are at TUHH right now, not just your friends.",
    "Nobody is named, fewer than 5 shows as “a few” so nobody can be singled out, and ghost mode is never counted.",
    "To leave yourself out, turn off “Count me on campus” in Settings → Privacy.",
  ],
};
