// Right after someone sends a friend request, the app calls this so the other person hears about
// it (#99): "Jonas wants to be friends on Campus Radar". Tapping it opens the Groups tab, where the
// request waits with Accept / Not now (no buttons on the notification itself).
//   POST /functions/v1/friend-request-notify  {"to": "<their user id>"}  (signed in; the app's login token)
// claim_friend_request_notification (supabase/migrations/…_friend_request_notifications.sql)
// decides whether it may go out: only the sender, only right after sending, once per person in
// 14 days, 10 an hour. Only phones that turned notifications on are reached (sendPush).
import { adminClient, callerId } from "../_shared/admin-client.ts";
import { sendPush } from "../_shared/expo-push.ts";
import { preflight, reply } from "../_shared/http.ts";
import { friendRequestExpiry, friendRequestMessage } from "../_shared/messages.ts";

const USER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return preflight();
  }
  if (request.method !== "POST") {
    return reply(405, { error: "Use POST." });
  }
  const admin = adminClient();
  const userId = await callerId(admin, request);
  if (userId === null) {
    return reply(401, { error: "Not signed in." });
  }
  let to: unknown;
  try {
    to = ((await request.json()) as { to?: unknown }).to;
  } catch {
    to = undefined;
  }
  if (typeof to !== "string" || !USER_ID.test(to)) {
    return reply(400, { error: "Send the id of the person you asked." });
  }

  const { data, error } = await admin.rpc("claim_friend_request_notification", { sender: userId, recipient: to });
  if (error) {
    console.error("friend-request-notify: claim failed:", error.message);
    return reply(500, { error: "Couldn't send." });
  }
  const claim = (data as { sender_name: string }[])[0];
  // The same answer whether a notification went out or not: whoever sent the request must not
  // learn whether the other person has notifications on, or whether they said "Not now".
  if (claim === undefined) {
    // No waiting request from this caller, already notified, or too many this hour.
    return reply(200, { ok: true });
  }
  try {
    await sendPush(admin, [to], (language) => ({
      ...friendRequestMessage(claim.sender_name, language),
      data: { kind: "friend-request", from: userId },
      expiresAt: friendRequestExpiry(new Date()),
    }));
    return reply(200, { ok: true });
  } catch (e) {
    console.error("friend-request-notify failed:", e instanceof Error ? e.message : e);
    return reply(502, { error: "Couldn't send." });
  }
});
