// A Supabase client with the project's secret key, for Edge Functions only (never the app).
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.118.0";

// New-style secret keys first, the legacy service_role key as a fallback (local stack).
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

export function adminClient(): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL") ?? "", secretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// The signed-in person who called the function, from their login token, or null.
export async function callerId(admin: SupabaseClient, request: Request): Promise<string | null> {
  const jwt = (request.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (jwt === "") {
    return null;
  }
  const { data, error } = await admin.auth.getUser(jwt);
  return error || !data.user ? null : data.user.id;
}
