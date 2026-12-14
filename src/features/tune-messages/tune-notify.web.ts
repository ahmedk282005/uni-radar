// The web version (only run locally for visual checks) has no notifications: the switch is hidden
// there and these do nothing. The messages themselves still show in the Wallet.
import type { Notice } from "./tune-feed";

export const TUNE_NOTICES_SUPPORTED = false;

export type NoticePermission = "granted" | "blocked";

export async function noticePermission(): Promise<NoticePermission> {
  return "blocked";
}

export async function askNoticePermission(): Promise<NoticePermission> {
  return "blocked";
}

export async function showNotices(_notices: readonly Notice[]): Promise<void> {}

export async function dismissNotices(): Promise<void> {}
