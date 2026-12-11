import "@/lib/install-local-storage";

// Which part of the Campus tab shows (#217): Events or Mensa. Kept on the phone, so the tab
// opens where you were last (someone who checks the Mensa every lunch doesn't tap twice).
export type CampusPart = "events" | "mensa";

const PART_KEY = "uni-radar.campus-part";

export function readCampusPart(): CampusPart {
  const stored = localStorage.getItem(PART_KEY);
  // A phone that last showed the study spaces (removed Dec 11) opens on the events.
  return stored === "mensa" ? stored : "events";
}

export function rememberCampusPart(part: CampusPart): void {
  localStorage.setItem(PART_KEY, part);
}
