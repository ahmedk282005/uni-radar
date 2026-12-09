import "@/lib/install-local-storage";

// Which part of the Campus tab shows (#217): Events, Mensa or Study spaces (#222). Kept on the phone, so the tab
// opens where you were last (someone who checks the Mensa every lunch doesn't tap twice).
export type CampusPart = "events" | "mensa" | "study";

const PART_KEY = "uni-radar.campus-part";

export function readCampusPart(): CampusPart {
  const stored = localStorage.getItem(PART_KEY);
  return stored === "mensa" || stored === "study" ? stored : "events";
}

export function rememberCampusPart(part: CampusPart): void {
  localStorage.setItem(PART_KEY, part);
}
