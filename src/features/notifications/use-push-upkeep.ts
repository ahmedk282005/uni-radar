import { useEffect } from "react";

import { refreshPushToken } from "./push-registration";

// Once per app start (and sign-in): if notifications are on, tell the server this phone is
// still here, with its current token. Failures are ignored; the next start tries again.
export function usePushUpkeep(userId: string | null): void {
  useEffect(() => {
    if (userId === null) {
      return;
    }
    refreshPushToken(userId).catch(() => {});
  }, [userId]);
}
