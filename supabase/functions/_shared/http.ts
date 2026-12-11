// Answers for Edge Functions the app calls with supabase.functions.invoke. The web version runs
// on another site (GitHub Pages), so before each call the browser asks (an OPTIONS "preflight")
// whether that site may send the app's headers here. corsHeaders, kept in step with the headers
// supabase-js sends, says yes. Safe to allow every site: the login travels in a header, never in
// a cookie, so another site can't use someone's login without having it.
import { corsHeaders } from "npm:@supabase/supabase-js@2.118.0/cors";

export function preflight(): Response {
  return new Response("ok", { headers: corsHeaders });
}

export function reply(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
