// The campus map's numbers (#125). The database counts; only numbers come back, never who.
import { CAMPUS_BUILDINGS } from "@/constants/campus-buildings";
import { strings } from "@/lib/i18n/strings";
import { supabase } from "@/lib/supabase";

import { parseCampusCounts, type CampusCounts } from "./campus-counts";
import { campusMapStrings } from "./strings";

const KNOWN_IDS = CAMPUS_BUILDINGS.map((building) => building.id);

export async function fetchCampusCounts(): Promise<CampusCounts> {
  const { data, error } = await supabase.rpc("campus_counts");
  const counts = error ? null : parseCampusCounts(data, KNOWN_IDS);
  if (counts === null) {
    throw new Error(strings(campusMapStrings).loadError);
  }
  return counts;
}
