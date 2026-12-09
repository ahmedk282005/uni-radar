import { File } from "expo-file-system";

import { strings } from "@/lib/i18n/strings";

import { timetableStrings } from "./strings";
import { MAX_CALENDAR_BYTES } from "./timetable";

export type PickOutcome =
  | { status: "canceled" }
  | { status: "picked"; name: string | null; bytes: Uint8Array }
  | { status: "error"; message: string };

// Phones: the system's file picker from expo-file-system, which is already in the app (the
// enrollment certificate uses it), so no new native module and the planner ships as an update.
// Any file type: phones label .ics files differently (text/calendar, or nothing at all), so the
// content decides (read-timetable.ts). The web version has its own file.
export async function pickCalendarFile(): Promise<PickOutcome> {
  const picked = await File.pickFileAsync();
  if (picked.canceled) {
    return { status: "canceled" };
  }
  const file = picked.result;
  try {
    if ((file.size ?? 0) > MAX_CALENDAR_BYTES) {
      return { status: "error", message: strings(timetableStrings).tooBig };
    }
    return { status: "picked", name: file.name, bytes: await file.bytes() };
  } catch {
    return { status: "error", message: strings(timetableStrings).couldNotRead };
  }
}
