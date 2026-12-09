import { supabase } from "@/lib/supabase";
import type { Language } from "@/lib/i18n/language";
import { strings } from "@/lib/i18n/strings";
import { notificationStrings } from "./strings";

// Adds this phone to the caller's phones that get notifications (or refreshes it). The language
// is the app's current one, so the server words this phone's notifications in it (#155).
export async function registerPushToken(token: string, platform: "android" | "ios", language: Language): Promise<void> {
  let { error } = await supabase.rpc("register_push_token", { token, platform, language });
  // Until the live database has the language column (migration …_push_language), the function
  // only knows two arguments and PostgREST says it can't find this one. Register without the
  // language then, so an update that reaches phones before the database never breaks turning
  // notifications on. Can go once the migration is live everywhere.
  if (error?.code === "PGRST202") {
    ({ error } = await supabase.rpc("register_push_token", { token, platform }));
  }
  if (error) {
    throw new Error(strings(notificationStrings).turnOnError);
  }
}

export async function unregisterPushToken(token: string): Promise<void> {
  const { error } = await supabase.rpc("unregister_push_token", { token });
  if (error) {
    throw new Error(strings(notificationStrings).turnOffError);
  }
}

// Asks the server to send a notification to the caller's own phones. Returns how many phones
// Expo accepted it for (0 = none registered).
export async function sendTestNotification(): Promise<number> {
  const { data, error } = await supabase.functions.invoke<{ sent: number }>("push-test", { method: "POST" });
  if (error || data === null || typeof data.sent !== "number") {
    throw new Error(strings(notificationStrings).testError);
  }
  return data.sent;
}

// How many pings (wave, coffee, …) friends sent while no phone of yours had notifications on
// (#254). 0 when the live database doesn't have this yet (an update can reach phones first), and
// when it can't be loaded: the card is a nudge, not worth an error.
export async function fetchMissedPings(): Promise<number> {
  const { data, error } = await supabase.rpc("my_missed_pings");
  return error || typeof data !== "number" ? 0 : data;
}
