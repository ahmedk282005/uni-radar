// Settings → Notifications → "Send a test": sends a notification to the caller's own phones,
// so anyone can check that notifications reach them. Only ever to yourself.
//   POST /functions/v1/push-test  (signed in; the app's login token in Authorization)
import { adminClient, callerId } from "../_shared/admin-client.ts";
import { sendPush } from "../_shared/expo-push.ts";

function reply(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return reply(405, { error: "Use POST." });
  }
  const admin = adminClient();
  const userId = await callerId(admin, request);
  if (userId === null) {
    return reply(401, { error: "Not signed in." });
  }
  try {
    const sent = await sendPush(admin, [userId], {
      title: "Campus Radar",
      body: "Notifications work. You'll hear from your friends here.",
      data: { kind: "test" },
    });
    return reply(200, { sent });
  } catch (e) {
    console.error("push-test failed:", e instanceof Error ? e.message : e);
    return reply(502, { error: "Couldn't send." });
  }
});
