// "Coffee?" to a friend at uni (#26): one tap on the radar, one notification.
//   POST /functions/v1/ping  {"to": "<friend's user id>", "kind": "wave" | "coffee" | "mensa" | "study"}
// claim_ping (supabase/migrations/…_pings.sql) decides whether it may go out: only to friends
// at uni (never in ghost mode), one per friend every 10 minutes, 10 an hour.
import { adminClient, callerId } from "../_shared/admin-client.ts";
import { sendPush } from "../_shared/expo-push.ts";
import { preflight, reply } from "../_shared/http.ts";
import { isPingKind, pingExpiry, pingMessage } from "../_shared/messages.ts";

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
  let body: { to?: unknown; kind?: unknown };
  try {
    body = (await request.json()) as { to?: unknown; kind?: unknown };
  } catch {
    body = {};
  }
  const { to, kind } = body;
  if (typeof to !== "string" || !USER_ID.test(to) || !isPingKind(kind)) {
    return reply(400, { error: "Send a friend's id and a kind of ping." });
  }

  const { data, error } = await admin.rpc("claim_ping", { sender: userId, recipient: to });
  const claim = (data as { result: string; sender_name: string | null }[] | null)?.[0];
  if (error || claim === undefined) {
    console.error("ping: claim failed:", error?.message ?? "no row");
    return reply(500, { error: "Couldn't send." });
  }
  if (claim.result !== "ok") {
    // not_friends, not_here, too_soon or too_many: the app says what it means.
    return reply(200, { result: claim.result, sent: 0 });
  }
  try {
    const sent = await sendPush(admin, [to], (language) => ({
      ...pingMessage(kind, claim.sender_name ?? (language === "de" ? "Jemand" : "A friend"), language),
      data: { kind: "ping", from: userId },
      expiresAt: pingExpiry(new Date()),
    }));
    // sent 0: their phone has notifications off (or the app isn't installed any more). Count it,
    // so the radar can tell them what they missed (#254): a number only, never who or what.
    if (sent === 0) {
      const { error: missedError } = await admin.rpc("note_missed_ping", { recipient: to });
      if (missedError) {
        // The ping itself was handled; a lost count isn't worth failing the request.
        console.error("ping: couldn't count a missed ping:", missedError.message);
      }
    }
    return reply(200, { result: "ok", sent });
  } catch (e) {
    console.error("ping failed:", e instanceof Error ? e.message : e);
    return reply(502, { error: "Couldn't send." });
  }
});
