import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";

import { noticePermission, TUNE_NOTICES_SUPPORTED, type NoticePermission } from "./tune-notify";

// Whether the phone lets TUNE notifications through, for the warning on the Wallet (owner,
// Dec 15). Looked at again when the tab opens and when the app comes back, e.g. from the
// phone's settings; `recheck` after the app itself changed something. null: not known (yet), or
// no notifications on this platform.
export function useNoticePermission(): { permission: NoticePermission | null; recheck: () => void } {
  const [permission, setPermission] = useState<NoticePermission | null>(null);

  const recheck = useCallback(() => {
    if (!TUNE_NOTICES_SUPPORTED) return;
    noticePermission()
      .then(setPermission)
      .catch(() => setPermission(null));
  }, []);

  useFocusEffect(recheck);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") recheck();
    });
    return () => subscription.remove();
  }, [recheck]);

  return { permission, recheck };
}
