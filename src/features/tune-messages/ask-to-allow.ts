import { Linking } from "react-native";

import { confirmAction } from "@/lib/dialogs";

import { noticePermission, TUNE_NOTICES_SUPPORTED } from "./tune-notify";

type AllowWords = { notificationsOffTitle: string; notificationsOffText: string; openPhoneSettings: string };

// TUNE notifications are wanted but the phone blocks them (owner, Dec 14): ask straight away to
// allow them in the phone's settings: after a "no", the phone often won't ask again by itself.
export function askToAllow(s: AllowWords): void {
  confirmAction({
    title: s.notificationsOffTitle,
    message: s.notificationsOffText,
    confirmLabel: s.openPhoneSettings,
    onConfirm: () => void Linking.openSettings(),
  });
}

export async function askToAllowIfBlocked(s: AllowWords): Promise<void> {
  if (TUNE_NOTICES_SUPPORTED && (await noticePermission().catch(() => null)) === "blocked") {
    askToAllow(s);
  }
}
