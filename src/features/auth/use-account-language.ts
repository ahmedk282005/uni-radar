import type { Session } from "@supabase/supabase-js";
import { useEffect } from "react";

import { useLanguage } from "@/lib/i18n/strings";
import { supabase } from "@/lib/supabase";

import { accountLanguageNeedsSaving } from "./account-language";

// While signed in: keeps the app's language saved in the account, so the confirm and reset
// emails come in it (#155). Runs at start, after signing in and when the language changes in
// Settings; does nothing when it's already saved. Failures (offline) are ignored: the next
// start tries again, and the email is simply English until then.
export function useAccountLanguage(session: Session | null): void {
  const language = useLanguage();
  const userId = session?.user.id ?? null;
  const metadata: unknown = session?.user.user_metadata;
  const needsSaving = userId !== null && accountLanguageNeedsSaving(metadata, language);

  useEffect(() => {
    if (!needsSaving) {
      return;
    }
    supabase.auth.updateUser({ data: { language } }).catch(() => {});
  }, [needsSaving, language, userId]);
}
