// Right after the app saved "at uni", it calls this so friends who asked hear about it (#25).
//   POST /functions/v1/arrival-notify  (signed in; the app's login token; no body)
// Sends whatever arrivals are due (see _shared/arrivals.ts); the rules live in the database.
import { adminClient, callerId } from "../_shared/admin-client.ts";
import { sendArrivalNotifications } from "../_shared/arrivals.ts";
import { preflight, reply } from "../_shared/http.ts";

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return preflight();
  }
  if (request.method !== "POST") {
    return reply(405, { error: "Use POST." });
  }
  const admin = adminClient();
  if ((await callerId(admin, request)) === null) {
    return reply(401, { error: "Not signed in." });
  }
  try {
    return reply(200, { sent: await sendArrivalNotifications(admin) });
  } catch (e) {
    console.error("arrival-notify failed:", e instanceof Error ? e.message : e);
    return reply(502, { error: "Couldn't send." });
  }
});
