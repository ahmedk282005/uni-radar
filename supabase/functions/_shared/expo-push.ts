// Sending push notifications through Expo's push service (#23).
//
// Expo forwards each message to Google (FCM, Android) or Apple (APNs, iPhone) with the
// credentials stored in the EAS project, so this server never holds Firebase or Apple keys.
// Every notification feature (plans, arrivals, pings) sends through sendPush, so the rules
// live in one place: only people who turned notifications on have tokens, and tokens Expo
// reports as dead are removed. Callers decide *who* may be notified (ghost mode, opt-ins).
// Never put a location into a message.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
// Expo accepts at most 100 messages per request.
const BATCH_SIZE = 100;

export type PushMessage = {
  title: string;
  body: string;
  // Read by the app when the notification is tapped (e.g. which plan to open).
  data?: Record<string, string>;
  // Buttons under the notification: a category the app set up with setNotificationCategoryAsync
  // (src/features/notifications/notification-actions.ts). Phones that don't know it yet show
  // the notification without buttons.
  categoryId?: string;
  // A phone that is off or offline gets the message until then, and never after: "Mensa at
  // 12:30" is no use at 14:00. Without it Expo keeps trying for four weeks.
  expiresAt?: Date;
};

type Ticket = { status: "ok"; id: string } | { status: "error"; message: string; details?: { error?: string } };

// Sends the message to every phone of these people. Returns how many phones Expo accepted.
export async function sendPush(admin: SupabaseClient, userIds: string[], message: PushMessage): Promise<number> {
  if (userIds.length === 0) {
    return 0;
  }
  const { data, error } = await admin.rpc("push_tokens_for", { user_ids: userIds });
  if (error) {
    throw new Error(`Couldn't load push tokens: ${error.message}`);
  }
  const tokens = (data as { token: string }[]).map((row) => row.token);

  const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json" };
  // Optional: with "Enhanced push security" on in the Expo project, Expo only accepts
  // messages that carry this access token (set with `supabase secrets set`).
  const accessToken = Deno.env.get("EXPO_ACCESS_TOKEN");
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  let accepted = 0;
  const dead: string[] = [];
  for (let start = 0; start < tokens.length; start += BATCH_SIZE) {
    const batch = tokens.slice(start, start + BATCH_SIZE);
    const response = await fetch(EXPO_PUSH_URL, {
      method: "POST",
      headers,
      body: JSON.stringify(
        batch.map((to) => ({
          to,
          title: message.title,
          body: message.body,
          data: message.data ?? {},
          sound: "default",
          priority: "high",
          // The Android channel the app creates (src/features/notifications/push-registration.ts).
          channelId: "default",
          ...(message.categoryId ? { categoryId: message.categoryId } : {}),
          ...(message.expiresAt ? { expiration: Math.floor(message.expiresAt.getTime() / 1000) } : {}),
        })),
      ),
    });
    if (!response.ok) {
      throw new Error(`Expo push service answered ${response.status}`);
    }
    const tickets = ((await response.json()) as { data: Ticket[] }).data;
    tickets.forEach((ticket, index) => {
      if (ticket.status === "ok") {
        accepted += 1;
      } else if (ticket.details?.error === "DeviceNotRegistered") {
        // The app was uninstalled or notifications were turned off in the phone's settings.
        dead.push(batch[index]);
      } else {
        // No token in the log: it identifies a phone.
        console.error("Push not accepted:", ticket.details?.error ?? ticket.message);
      }
    });
  }

  if (dead.length > 0) {
    await admin.rpc("forget_push_tokens", { tokens: dead });
  }
  return accepted;
}
