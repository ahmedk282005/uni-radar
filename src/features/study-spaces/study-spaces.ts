import type { InfoText } from "@/components/ui/InfoButton";
import { strings } from "@/lib/i18n/strings";

import { isStudyRoomId, type StudyRoomId } from "./rooms";
import { studySpacesStrings } from "./strings";

// Study spaces live (#222). Reports come from `rpc("study_space_reports")`
// (supabase/migrations/…_study_spaces.sql): room, answer and the minute, never who.

export type SpaceLevel = "lots" | "few" | "full";

export const SPACE_LEVELS: readonly SpaceLevel[] = ["lots", "few", "full"];

export type SpaceReport = { room: StudyRoomId; level: SpaceLevel; reportedAt: Date };

// How a room looks right now: the newest answer, how many people answered, and when.
export type RoomSummary = { level: SpaceLevel; reports: number; newestAt: Date };

// The server keeps reports this long; the app drops them at the same age, so a room doesn't keep
// an old answer between two refreshes.
export const REPORT_LIFETIME_MS = 45 * 60 * 1000;

// What report_study_space answers (anything else is treated as a failure).
export type ReportResult = "ok" | "not_at_uni" | "too_soon" | "too_many";

function isLevel(value: unknown): value is SpaceLevel {
  return typeof value === "string" && (SPACE_LEVELS as readonly string[]).includes(value);
}

// Rows → reports. Rooms this version doesn't know (added in a newer app) are skipped; anything
// malformed gives null, so the screen shows an error instead of wrong answers.
export function parseSpaceReports(data: unknown): SpaceReport[] | null {
  if (!Array.isArray(data)) {
    return null;
  }
  const reports: SpaceReport[] = [];
  for (const row of data) {
    if (typeof row !== "object" || row === null) {
      return null;
    }
    const { room, level, reported_at } = row as { room?: unknown; level?: unknown; reported_at?: unknown };
    if (typeof room !== "string" || !isLevel(level) || typeof reported_at !== "string") {
      return null;
    }
    const reportedAt = new Date(reported_at);
    if (Number.isNaN(reportedAt.getTime())) {
      return null;
    }
    if (isStudyRoomId(room)) {
      reports.push({ room, level, reportedAt });
    }
  }
  return reports;
}

// One summary per room with reports from the last 45 minutes. The newest answer wins: rooms fill
// up and empty quickly, so an older "Lots of space" says less than a newer "Full".
export function summarizeReports(reports: readonly SpaceReport[], now: Date): Map<StudyRoomId, RoomSummary> {
  const summaries = new Map<StudyRoomId, RoomSummary>();
  for (const report of reports) {
    const age = now.getTime() - report.reportedAt.getTime();
    if (age > REPORT_LIFETIME_MS) {
      continue;
    }
    const known = summaries.get(report.room);
    if (known === undefined) {
      summaries.set(report.room, { level: report.level, reports: 1, newestAt: report.reportedAt });
    } else {
      const isNewer = report.reportedAt.getTime() > known.newestAt.getTime();
      summaries.set(report.room, {
        level: isNewer ? report.level : known.level,
        reports: known.reports + 1,
        newestAt: isNewer ? report.reportedAt : known.newestAt,
      });
    }
  }
  return summaries;
}

export function levelText(level: SpaceLevel): string {
  return strings(studySpacesStrings)[level];
}

// "just now" under two minutes, then "10 min ago". Times arrive rounded down to the minute, so
// a few seconds in the future (a phone clock running slow) also counts as just now.
export function ageText(at: Date, now: Date): string {
  const s = strings(studySpacesStrings);
  const minutes = Math.floor((now.getTime() - at.getTime()) / 60_000);
  return minutes < 2 ? s.justNow : s.minutesAgo(minutes);
}

// The line under a room: "2 reports · 10 min ago", or "No reports yet".
export function reportsLine(summary: RoomSummary | undefined, now: Date): string {
  const s = strings(studySpacesStrings);
  if (summary === undefined) {
    return s.noReports;
  }
  return `${s.reports(summary.reports)} · ${ageText(summary.newestAt, now)}`;
}

// What the report sheet says after a tap.
export function reportOutcome(result: ReportResult): { text: string; isSent: boolean } {
  const s = strings(studySpacesStrings);
  switch (result) {
    case "ok":
      return { text: s.thanks, isSent: true };
    case "not_at_uni":
      return { text: s.notAtUni, isSent: false };
    case "too_soon":
      return { text: s.tooSoon, isSent: false };
    case "too_many":
      return { text: s.tooMany, isSent: false };
  }
}

export function isReportResult(value: unknown): value is ReportResult {
  return value === "ok" || value === "not_at_uni" || value === "too_soon" || value === "too_many";
}

export function roomName(id: StudyRoomId): string {
  return strings(studySpacesStrings)[`room.${id}`];
}

export function roomSize(id: StudyRoomId): string {
  return strings(studySpacesStrings)[`size.${id}`];
}

// Behind the ⓘ next to the title.
export function studySpacesInfo(): InfoText {
  const s = strings(studySpacesStrings);
  return { title: s.infoTitle, text: [s.info1, s.info2, s.info3] };
}
