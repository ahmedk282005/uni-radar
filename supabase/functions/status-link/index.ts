// The link an iPhone Shortcuts automation opens when its owner arrives at or leaves campus:
//   GET /functions/v1/status-link?token=<64 hex>&status=at_uni|not_at_uni
// No login (a shortcut can't sign in; verify_jwt is off in config.jsonc): the token is the
// credential, checked by set_status_with_token. Nothing about the request is stored or logged.
import { createClient } from "npm:@supabase/supabase-js@2.118.0";

import { sendArrivalNotifications } from "../_shared/arrivals.ts";

const STATUSES = ["at_uni", "not_at_uni"];
const TOKEN_PATTERN = /^[0-9a-f]{64}$/;

const MESSAGES: Record<string, [number, string]> = {
  saved: [200, "Saved."],
  ghost_mode: [200, "Not saved: ghost mode is on."],
  unknown: [404, "This link no longer works. Make a new one in Campus Radar."],
};

// The project's secret key, only ever used here on the server. New-style keys first.
function secretKey(): string {
  const keys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (keys) {
    const parsed = JSON.parse(keys) as Record<string, string>;
    if (parsed.default) {
      return parsed.default;
    }
  }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
}

function reply(status: number, text: string): Response {
  return new Response(text + "\n", {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}

Deno.serve(async (request) => {
  if (request.method !== "GET" && request.method !== "POST") {
    return reply(405, "Use GET.");
  }
  const params = new URL(request.url).searchParams;
  const token = params.get("token") ?? "";
  const status = params.get("status") ?? "";
  if (!TOKEN_PATTERN.test(token) || !STATUSES.includes(status)) {
    return reply(400, "This link is incomplete. Copy it again from Campus Radar.");
  }

  const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", secretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await admin.rpc("set_status_with_token", { token, new_status: status });
  if (error || typeof data !== "string" || !(data in MESSAGES)) {
    return reply(500, "Couldn't save. Please try again.");
  }
  if (data === "saved" && status === "at_uni") {
    // Friends who asked to hear when this person arrives (#25). The database decides whether
    // this was an arrival at all; a failure here must never fail the automation.
    try {
      await sendArrivalNotifications(admin);
    } catch (e) {
      console.error("status-link: arrival notifications failed:", e instanceof Error ? e.message : e);
    }
  }
  const [code, text] = MESSAGES[data];
  return reply(code, text);
});
