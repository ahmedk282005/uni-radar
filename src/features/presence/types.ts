import type { Weekday } from "@/features/usual-days/usual-days";

// Same three values as the `presence.status` column in the database (see docs/SPEC.md).
export type PresenceStatus = "at_uni" | "not_at_uni" | "hidden";

// What the at-uni toggle (and later the geofence) may set. "hidden" is only ever set
// and cleared by ghost mode (milestone 6).
export type SharedStatus = "at_uni" | "not_at_uni";

// One friend in the group, as the "Who's at uni" screen sees them.
// Deliberately no coordinates: the server only ever knows status + building (privacy rule 1).
export type Member = {
  id: string;
  displayName: string;
  status: PresenceStatus;
  // null when GPS accuracy was too poor to pick a building, or when not at uni.
  building: string | null;
  // When the current status began; shown as "At uni since 09:12".
  since: Date;
  // When the row was last refreshed (even without a status change); used for the
  // "Unknown after 12 h" rule.
  updatedAt: Date;
  // A short line while at uni ("in the library till 3"), and when it was written. The server
  // deletes it when the person leaves; the app hides one from before today (status-display.ts).
  note: string | null;
  noteSetAt: Date | null;
  // The weekdays they're usually at uni, picked by hand (#120). Only the group page loads them,
  // so it's optional: the radar's query leaves it out.
  usualDays?: Weekday[];
};
