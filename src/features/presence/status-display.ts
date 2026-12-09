import { buildingLabel } from "@/features/building/nearest-building";
import { strings } from "@/lib/i18n/strings";
import { formatDayTime, isSameDay } from "@/lib/time";

import { presenceStrings } from "./strings";
import type { Member, PresenceStatus } from "./types";

// After this long without a refresh, "at uni" can't be trusted any more
// (e.g. the phone died on campus) — see "Stale status rule" in docs/SPEC.md.
export const STALE_AFTER_MS = 12 * 60 * 60 * 1000;

// What the screen shows. Same as PresenceStatus plus "unknown", which only exists
// on the device — the server never stores it.
export type DisplayStatus = PresenceStatus | "unknown";

// `now` is a parameter (not read inside) so tests can pretend it's any time of day.
export function getDisplayStatus(member: Member, now: Date): DisplayStatus {
  // Ghost mode wins, no matter how old the row is.
  if (member.status === "hidden") {
    return "hidden";
  }

  const ageMs = now.getTime() - member.updatedAt.getTime();
  if (member.status === "at_uni" && ageMs > STALE_AFTER_MS) {
    return "unknown";
  }

  return member.status;
}

export function getStatusLabel(member: Member, now: Date): string {
  switch (getDisplayStatus(member, now)) {
    case "at_uni": {
      // `since`, not `updatedAt`: a refresh without a status change mustn't move this time.
      // The date is added when it wasn't today, so a status left over from yesterday is obvious.
      const since = strings(presenceStrings).atUniSince(formatDayTime(member.since, now));
      return member.building === null ? since : `${since} · ${nearBuilding(member.building)}`;
    }
    case "not_at_uni":
      return strings(presenceStrings).notAtUni;
    case "hidden":
      return strings(presenceStrings).hidden;
    case "unknown":
      return strings(presenceStrings).unknown;
  }
}

// "near the Mensa (I)". Only set while at uni, and only for people who turned it on.
export function nearBuilding(building: string): string {
  return strings(presenceStrings).nearBuilding(building, buildingLabel(building));
}

// The building in as few words as possible, for the radar (#127): "Mensa (I)", "Library (J)",
// "Building K". The group page keeps the longer "near the Mensa (I)".
export function shortBuildingName(building: string): string {
  return strings(presenceStrings).buildingName(building, buildingLabel(building));
}

// A friend's line on the radar (#127): only that they're at uni and, if they share it, where.
// It has to fit one line on a small phone, so since when (and from which day) is left to the
// group page, which has room for getStatusLabel. Only for people who count as at uni.
export function radarStatusText(member: Member): string {
  const s = strings(presenceStrings);
  return member.building === null ? s.atUni : s.atUniIn(shortBuildingName(member.building));
}

// The note to show, if any: only while the person counts as at uni, and only from today (notes
// are "gone at midnight"; the server only deletes them when the person leaves campus).
export function visibleNote(member: Member, now: Date): string | null {
  if (member.note === null || member.noteSetAt === null) {
    return null;
  }
  if (getDisplayStatus(member, now) !== "at_uni" || !isSameDay(member.noteSetAt, now)) {
    return null;
  }
  return member.note;
}

// Until when the person is free (#221), if they are right now: only while they count as at uni,
// and only until the time they picked (the server keeps a passed time until the row's next update).
export function visibleFreeUntil(member: Member, now: Date): Date | null {
  if (member.freeUntil === null || member.freeUntil.getTime() <= now.getTime()) {
    return null;
  }
  return getDisplayStatus(member, now) === "at_uni" ? member.freeUntil : null;
}

// People at uni first, then everyone else; alphabetical within each group.
// Returns a new array and leaves the input untouched, because React relies on
// state never being changed in place.
export function sortMembers(members: Member[], now: Date): Member[] {
  return [...members].sort((a, b) => {
    const aAtUni = getDisplayStatus(a, now) === "at_uni";
    const bAtUni = getDisplayStatus(b, now) === "at_uni";
    if (aAtUni !== bAtUni) {
      return aAtUni ? -1 : 1;
    }
    return a.displayName.localeCompare(b.displayName);
  });
}
