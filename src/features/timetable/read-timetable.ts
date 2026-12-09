import { strings } from "@/lib/i18n/strings";
import { withTimeout } from "@/lib/with-timeout";

import { timetableStrings } from "./strings";
import { decodeCalendarBytes, isCalendarText, lessonsFromCalendar, MAX_CALENDAR_BYTES, type Lesson } from "./timetable";

export type ReadOutcome = { ok: true; lessons: Lesson[] } | { ok: false; message: string };

// TUNE can take a moment to build a semester's calendar, but a phone without signal shouldn't
// keep a spinner going for long.
const DOWNLOAD_TIMEOUT_MS = 30 * 1000;

// A calendar file's bytes → the courses in it, or what's wrong with it. A link may have no
// courses right now (the lecture-free weeks) and is still worth keeping; a file without courses
// from today on was probably the wrong one.
export function readCalendarBytes(bytes: Uint8Array, now: Date, emptyIsFine: boolean): ReadOutcome {
  const s = strings(timetableStrings);
  if (bytes.length > MAX_CALENDAR_BYTES) {
    return { ok: false, message: s.tooBig };
  }
  const text = decodeCalendarBytes(bytes);
  if (!isCalendarText(text)) {
    return { ok: false, message: s.notACalendar };
  }
  const lessons = lessonsFromCalendar(text, now);
  if (lessons.length === 0 && !emptyIsFine) {
    return { ok: false, message: s.noCoursesInFile };
  }
  return { ok: true, lessons };
}

// Reads TUNE's calendar link straight from the phone. Nothing goes through our server: the link
// has the student's personal key in it, and the timetable says where they are at what time.
export async function downloadTimetable(url: string, now: Date): Promise<ReadOutcome> {
  const s = strings(timetableStrings);
  let response: Response;
  try {
    response = await withTimeout(
      fetch(url, { headers: { Accept: "text/calendar, */*" } }),
      DOWNLOAD_TIMEOUT_MS,
      "timeout",
    );
  } catch {
    return { ok: false, message: s.linkFailed };
  }
  if (response.status === 401 || response.status === 403 || response.status === 404 || response.status === 410) {
    return { ok: false, message: s.linkRefused };
  }
  if (!response.ok) {
    return { ok: false, message: s.linkFailed };
  }
  try {
    const bytes = new Uint8Array(await withTimeout(response.arrayBuffer(), DOWNLOAD_TIMEOUT_MS, "timeout"));
    return readCalendarBytes(bytes, now, true);
  } catch {
    return { ok: false, message: s.linkFailed };
  }
}
