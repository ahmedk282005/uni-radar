// The server's record that someone agreed to the terms (#174, supabase/migrations/…_terms_acceptances.sql).
import { supabase } from "@/lib/supabase";

export async function sendTermsAccepted(version: string): Promise<void> {
  const { error } = await supabase.rpc("accept_terms", { p_version: version });
  if (error) {
    throw new Error(error.message);
  }
}
