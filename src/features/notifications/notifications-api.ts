import { supabase } from "@/lib/supabase";

// Adds this phone to the caller's phones that get notifications (or refreshes it).
export async function registerPushToken(token: string, platform: "android" | "ios"): Promise<void> {
  const { error } = await supabase.rpc("register_push_token", { token, platform });
  if (error) {
    throw new Error("Couldn't turn on notifications. Check your connection and try again.");
  }
}

export async function unregisterPushToken(token: string): Promise<void> {
  const { error } = await supabase.rpc("unregister_push_token", { token });
  if (error) {
    throw new Error("Couldn't turn off notifications. Check your connection and try again.");
  }
}

// Asks the server to send a notification to the caller's own phones. Returns how many phones
// Expo accepted it for (0 = none registered).
export async function sendTestNotification(): Promise<number> {
  const { data, error } = await supabase.functions.invoke<{ sent: number }>("push-test", { method: "POST" });
  if (error || data === null || typeof data.sent !== "number") {
    throw new Error("Couldn't send a test. Check your connection and try again.");
  }
  return data.sent;
}
