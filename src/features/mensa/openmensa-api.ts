import { strings } from "@/lib/i18n/strings";
import { withTimeout } from "@/lib/with-timeout";

import { parseMenuDays } from "./menu";
import { mensaStrings } from "./strings";
import type { MenuDay } from "./types";

// OpenMensa's free API, canteen 1745 "Mensa Harburg TU" (Denickestraße 22). It reads the
// Studierendenwerk Hamburg's website and needs no key. The browser allows the web version to
// call it directly (CORS), so the app and the web version both fetch it themselves: no Supabase
// function, nothing stored on our server. The request says nothing about who is asking.
const CANTEEN_URL = "https://openmensa.org/api/v2/canteens/1745";

// Every day from `fromDate` ("2026-12-08") on that has a menu, usually the rest of the week.
export async function fetchMenu(fromDate: string): Promise<MenuDay[]> {
  const response = await withTimeout(
    fetch(`${CANTEEN_URL}/meals?start=${fromDate}`, { headers: { Accept: "application/json" } }),
    10_000,
    strings(mensaStrings).tooSlow,
  );
  if (!response.ok) {
    throw new Error(strings(mensaStrings).serviceAnswered(response.status));
  }
  return parseMenuDays(await response.json());
}
