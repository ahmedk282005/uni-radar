import "@/lib/install-local-storage";

// Which part of the Campus tab shows (#217): the Mensa or the events. The tab opens on the Mensa
// (owner, Dec 11): it's what people check every day. Only the radar's "friends are going to an
// event today" line opens it on the events, once; the choice isn't remembered after that.
export type CampusPart = "mensa" | "events";

const ASKED_KEY = "uni-radar.campus-part";

// What the tab should show the next time it comes into view, without using up the request.
export function peekCampusPart(): CampusPart {
  return localStorage.getItem(ASKED_KEY) === "events" ? "events" : "mensa";
}

// The same, and the request is used up: next time the tab opens on the Mensa again.
export function takeCampusPart(): CampusPart {
  const part = peekCampusPart();
  localStorage.removeItem(ASKED_KEY);
  return part;
}

// Asks the tab to open on `part` the next time it comes into view (before navigating there).
export function openCampusOn(part: CampusPart): void {
  localStorage.setItem(ASKED_KEY, part);
}
