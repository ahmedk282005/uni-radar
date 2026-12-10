import { useTodayCounts } from "@/features/campus/use-today-counts";

import { MENSA_CALL_SLOTS } from "./mensa-call";
import { fetchMensaCallsToday, setMyMensaCall } from "./mensa-call-api";

// Today's Mensa calls (#285) and your own, for the Mensa page and the radar's campus card.
export function useMensaCall() {
  return useTodayCounts(fetchMensaCallsToday, setMyMensaCall, MENSA_CALL_SLOTS);
}
