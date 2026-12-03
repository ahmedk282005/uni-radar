import { supabase } from "@/lib/supabase";

const LOAD_ERROR = "Couldn't load your name. Check your connection and try again.";
const SAVE_ERROR = "Couldn't save your name. Check your connection and try again.";

export async function fetchMyDisplayName(userId: string): Promise<string> {
  const { data, error } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", userId)
    .single<{ display_name: string }>();
  if (error || data === null) {
    throw new Error(LOAD_ERROR);
  }
  return data.display_name;
}

export async function updateDisplayName(userId: string, displayName: string): Promise<void> {
  const { data, error } = await supabase
    .from("profiles")
    .update({ display_name: displayName.trim() })
    .eq("id", userId)
    // A refused update changes no rows without an error under RLS; count them to notice.
    .select("id")
    .overrideTypes<{ id: string }[], { merge: false }>();
  if (error || data === null || data.length !== 1) {
    throw new Error(SAVE_ERROR);
  }
}

// Deletes the login and everything that belongs to it (profile, status, memberships, and
// groups nobody else is in) in the database function delete_my_account.
export async function deleteMyAccount(): Promise<void> {
  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    throw new Error("Couldn't delete your account. Check your connection and try again.");
  }
}
