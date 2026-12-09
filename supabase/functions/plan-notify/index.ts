// Right after someone posts a plan, the app calls this so the rest of the group hears about it
// (#24): "Jonas asked: Mensa at 12:30" with "I'm in" / "Not today" buttons.
//   POST /functions/v1/plan-notify  {"planId": 123}  (signed in; the app's login token)
// claim_plan_notification (supabase/migrations/…_plan_notifications.sql) decides whether this
// plan may notify anyone and whom: only the poster can ask, once per plan, at most 5 plans an
// hour. Only phones that turned notifications on are reached (sendPush).
import { adminClient, callerId } from "../_shared/admin-client.ts";
import { sendPush } from "../_shared/expo-push.ts";
import { preflight, reply } from "../_shared/http.ts";
import { planExpiry, planMessage } from "../_shared/messages.ts";

type Claim = {
  recipient_ids: string[];
  poster_name: string;
  group_name: string;
  plan_title: string;
  plan_starts_at: string;
};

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
  let planId: unknown;
  try {
    planId = ((await request.json()) as { planId?: unknown }).planId;
  } catch {
    planId = undefined;
  }
  if (typeof planId !== "number" || !Number.isSafeInteger(planId)) {
    return reply(400, { error: "Send the plan's id." });
  }

  const { data, error } = await admin.rpc("claim_plan_notification", { target_plan_id: planId, caller: userId });
  if (error) {
    console.error("plan-notify: claim failed:", error.message);
    return reply(500, { error: "Couldn't send." });
  }
  const claim = (data as Claim[])[0];
  if (claim === undefined) {
    // Not the poster, already sent, too old or too many plans this hour: nothing to do.
    return reply(200, { sent: 0 });
  }

  const startsAt = new Date(claim.plan_starts_at);
  try {
    const sent = await sendPush(admin, claim.recipient_ids, (language) => ({
      ...planMessage({
        posterName: claim.poster_name,
        groupName: claim.group_name,
        title: claim.plan_title,
        startsAt,
        now: new Date(),
        language,
      }),
      data: { kind: "plan", planId: String(planId) },
      categoryId: "plan",
      expiresAt: planExpiry(startsAt),
    }));
    return reply(200, { sent });
  } catch (e) {
    console.error("plan-notify failed:", e instanceof Error ? e.message : e);
    return reply(502, { error: "Couldn't send." });
  }
});
