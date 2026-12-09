import "@/lib/install-local-storage";

import type { EventFilter } from "./events";

// Which calendars the Events list shows (#249): All, AStA or TUHH. Kept on the phone, so someone
// who only cares about the AStA's parties doesn't pick it again every time.
const FILTER_KEY = "uni-radar.events-filter";

export function readEventFilter(): EventFilter {
  const stored = localStorage.getItem(FILTER_KEY);
  return stored === "asta" || stored === "tuhh" ? stored : "all";
}

export function rememberEventFilter(filter: EventFilter): void {
  localStorage.setItem(FILTER_KEY, filter);
}
