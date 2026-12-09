import { strings } from "@/lib/i18n/strings";

import type { PickOutcome } from "./pick-calendar-file";
import { timetableStrings } from "./strings";
import { MAX_CALENDAR_BYTES } from "./timetable";

// The web build (only for visual checks since the web version was retired): the browser's own
// file picker.
export async function pickCalendarFile(): Promise<PickOutcome> {
  const file = await new Promise<globalThis.File | null>((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".ics,text/calendar";
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.oncancel = () => resolve(null);
    input.click();
  });
  if (file === null) {
    return { status: "canceled" };
  }
  if (file.size > MAX_CALENDAR_BYTES) {
    return { status: "error", message: strings(timetableStrings).tooBig };
  }
  try {
    return { status: "picked", name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) };
  } catch {
    return { status: "error", message: strings(timetableStrings).couldNotRead };
  }
}
