// Tells followers that a friend got to uni (#25): "Lena is at uni". Called by arrival-notify
// (after the app saved "at uni") and by status-link (after an iPhone automation).
// claim_arrival_notifications (supabase/migrations/…_arrival_alerts.sql) holds every rule: both
// opt-ins, once per arrival, a 2-hour pause, never while hidden. This only words and sends.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.118.0";

import { sendPush } from "./expo-push.ts";
import { arrivalExpiry, arrivalMessage } from "./messages.ts";

type Claim = { arriver_id: string; arriver_name: string; recipient_ids: string[] };

// Sends every arrival that is due, not only the caller's: whoever calls first sends it, and
// nobody can make an arrival notify twice. Returns how many phones Expo accepted.
export async function sendArrivalNotifications(admin: SupabaseClient): Promise<number> {
  const { data, error } = await admin.rpc("claim_arrival_notifications");
  if (error) {
    throw new Error(`Couldn't claim arrivals: ${error.message}`);
  }
  let sent = 0;
  for (const arrival of data as Claim[]) {
    try {
      sent += await sendPush(admin, arrival.recipient_ids, (language) => ({
        ...arrivalMessage(arrival.arriver_name, language),
        data: { kind: "arrival", userId: arrival.arriver_id },
        expiresAt: arrivalExpiry(new Date()),
      }));
    } catch (e) {
      // Already claimed, so it isn't retried: one missed "is at uni" beats a duplicate later.
      console.error("Arrival not sent:", e instanceof Error ? e.message : e);
    }
  }
  return sent;
}
