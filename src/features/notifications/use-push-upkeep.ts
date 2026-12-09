import { useEffect } from "react";

import { useLanguage } from "@/lib/i18n/strings";

import { refreshPushToken } from "./push-registration";

// Once per app start (and sign-in): if notifications are on, tell the server this phone is
// still here, with its current token and the app's language. Runs again when the language
// changes in Settings (#155), so notifications switch language right away and the buttons under
// plans too. Failures are ignored; the next start tries again.
export function usePushUpkeep(userId: string | null): void {
  const language = useLanguage();
  useEffect(() => {
    if (userId === null) {
      return;
    }
    refreshPushToken(userId).catch(() => {});
  }, [userId, language]);
}
