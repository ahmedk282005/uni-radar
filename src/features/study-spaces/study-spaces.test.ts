import { CAMPUS_BUILDINGS } from "@/constants/campus-buildings";
import { setLanguageForTests } from "@/lib/i18n/strings";

import { STUDY_PLACES, STUDY_ROOMS } from "./rooms";
import {
  ageText,
  parseSpaceReports,
  reportOutcome,
  reportsLine,
  roomName,
  roomSize,
  summarizeReports,
  type SpaceReport,
} from "./study-spaces";

const NOW = new Date("2026-12-09T13:00:00Z");
const minutesAgo = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000);

describe("the room list", () => {
  it("uses ids the database accepts, each once", () => {
    // Same pattern as the check in supabase/migrations/…_study_spaces.sql.
    for (const room of STUDY_ROOMS) {
      expect(room.id).toMatch(/^[a-z0-9-]{1,40}$/);
    }
    expect(new Set(STUDY_ROOMS.map((room) => room.id)).size).toBe(STUDY_ROOMS.length);
  });

  it("puts rooms only in buildings the campus map knows (or the library)", () => {
    const buildingIds = CAMPUS_BUILDINGS.map((building) => building.id);
    for (const place of STUDY_PLACES) {
      expect(place === "library" || buildingIds.includes(place)).toBe(true);
    }
  });

  it("has a name and size for every room in English and German", () => {
    for (const language of ["en", "de"] as const) {
      setLanguageForTests(language);
      for (const room of STUDY_ROOMS) {
        expect(roomName(room.id)).not.toBe("");
        expect(roomSize(room.id)).not.toBe("");
      }
    }
    setLanguageForTests("en");
  });
});

describe("parseSpaceReports", () => {
  it("reads rows and skips rooms this version doesn't know", () => {
    const reports = parseSpaceReports([
      { room: "q-group-rooms", level: "few", reported_at: "2026-12-09T12:50:00+00:00" },
      { room: "z-new-room", level: "full", reported_at: "2026-12-09T12:51:00+00:00" },
    ]);
    expect(reports).toEqual([{ room: "q-group-rooms", level: "few", reportedAt: new Date("2026-12-09T12:50:00Z") }]);
  });

  it("refuses anything unexpected instead of showing wrong answers", () => {
    expect(parseSpaceReports(null)).toBeNull();
    expect(parseSpaceReports([{ room: "a-lounge", level: "empty", reported_at: "2026-12-09T12:50:00Z" }])).toBeNull();
    expect(parseSpaceReports([{ room: "a-lounge", level: "few", reported_at: "yesterday" }])).toBeNull();
    expect(parseSpaceReports([{ room: "a-lounge", level: "few" }])).toBeNull();
  });
});

describe("summarizeReports", () => {
  const reports: SpaceReport[] = [
    { room: "q-group-rooms", level: "lots", reportedAt: minutesAgo(30) },
    { room: "q-group-rooms", level: "full", reportedAt: minutesAgo(5) },
    { room: "q-group-rooms", level: "few", reportedAt: minutesAgo(20) },
    { room: "a-lounge", level: "lots", reportedAt: minutesAgo(50) },
  ];

  it("shows the newest answer and counts every recent report", () => {
    const q = summarizeReports(reports, NOW).get("q-group-rooms");
    expect(q).toEqual({ level: "full", reports: 3, newestAt: minutesAgo(5) });
  });

  it("drops reports older than 45 minutes", () => {
    expect(summarizeReports(reports, NOW).has("a-lounge")).toBe(false);
  });
});

describe("texts", () => {
  afterEach(() => setLanguageForTests("en"));

  it("says how old a report is", () => {
    expect(ageText(minutesAgo(0), NOW)).toBe("just now");
    expect(ageText(new Date(NOW.getTime() + 30_000), NOW)).toBe("just now");
    expect(ageText(minutesAgo(10), NOW)).toBe("10 min ago");
    setLanguageForTests("de");
    expect(ageText(minutesAgo(10), NOW)).toBe("vor 10 Min.");
  });

  it("writes the line under a room", () => {
    expect(reportsLine(undefined, NOW)).toBe("No reports yet");
    expect(reportsLine({ level: "few", reports: 2, newestAt: minutesAgo(10) }, NOW)).toBe("2 reports · 10 min ago");
    expect(reportsLine({ level: "few", reports: 1, newestAt: minutesAgo(1) }, NOW)).toBe("1 report · just now");
    setLanguageForTests("de");
    expect(reportsLine({ level: "few", reports: 2, newestAt: minutesAgo(10) }, NOW)).toBe("2 Meldungen · vor 10 Min.");
  });

  it("explains why a report didn't go through", () => {
    expect(reportOutcome("ok").isSent).toBe(true);
    expect(reportOutcome("not_at_uni")).toEqual({ text: "Only people at uni can report (not in ghost mode).", isSent: false });
    expect(reportOutcome("too_soon").isSent).toBe(false);
    expect(reportOutcome("too_many").isSent).toBe(false);
  });
});
