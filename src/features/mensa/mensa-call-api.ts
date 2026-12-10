// Mensa call (#285). supabase/migrations/…_campus_mood_mensa_call_early_bird.sql keeps one time
// per person for today and hands out counts only.
import { parseTodayCounts, type TodayCount } from "@/features/campus/today-counts";
import { strings } from "@/lib/i18n/strings";
import { supabase } from "@/lib/supabase";

import { MENSA_CALL_SLOTS, type MensaCallSlot } from "./mensa-call";
import { mensaStrings } from "./strings";

export async function fetchMensaCallsToday(): Promise<TodayCount<MensaCallSlot>[]> {
  const { data, error } = await supabase.rpc("mensa_calls_today");
  const counts = error ? null : parseTodayCounts(data, "slot", MENSA_CALL_SLOTS);
  if (counts === null) {
    throw new Error(strings(mensaStrings).callLoadError);
  }
  return counts;
}

// null takes your call back.
export async function setMyMensaCall(slot: MensaCallSlot | null): Promise<void> {
  const { error } = await supabase.rpc("set_my_mensa_call", { new_slot: slot });
  if (error) {
    throw new Error(strings(mensaStrings).callSaveError);
  }
}
