// The language the app saves in the account, so the server can write the sign-in emails (confirm
// email, reset password) in it (#155). It lives in the account's user_metadata, which the email
// templates read as .Data.language (supabase/templates/). Pure parts, kept apart so they can be
// tested.
import type { Language } from "@/lib/i18n/language";

// Does the account need to be told the app's language? Yes when nothing is saved yet (accounts
// made before this existed) or when it differs (the person changed the language in Settings).
export function accountLanguageNeedsSaving(userMetadata: unknown, language: Language): boolean {
  const saved =
    typeof userMetadata === "object" && userMetadata !== null ? (userMetadata as Record<string, unknown>).language : undefined;
  return saved !== language;
}
