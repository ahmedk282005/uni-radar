import { supabase } from "@/lib/supabase";
import { settingsStrings } from "@/features/settings/strings";
import { strings } from "@/lib/i18n/strings";


export async function fetchMyDisplayName(userId: string): Promise<string> {
  const { data, error } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", userId)
    .single<{ display_name: string }>();
  if (error || data === null) {
    throw new Error(strings(settingsStrings).loadNameError);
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
    throw new Error(strings(settingsStrings).saveNameError);
  }
}

// Deletes the login and everything that belongs to it (profile, status, memberships, and
// groups nobody else is in) in the database function delete_my_account.
export async function deleteMyAccount(): Promise<void> {
  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    throw new Error(strings(settingsStrings).deleteAccountError);
  }
}
