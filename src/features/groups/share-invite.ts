import { Share } from "react-native";

import type { Group } from "./types";

// The download page (GitHub Pages): Android APK, plus the web version for iPhones. Public anyway,
// and a friend who gets the code usually doesn't have the app yet.
export const DOWNLOAD_PAGE_URL = "https://ahmedk282005.github.io/uni-radar/";

// A ready-made message: what it is, where to get the app, then the code, so a friend can follow
// it without asking back.
export function inviteMessage(group: Group): string {
  return [
    `Join my group "${group.name}" on Uni Radar, then we can see who's at uni right now.`,
    `1. Get the app: ${DOWNLOAD_PAGE_URL} (iPhone: open the web version there)`,
    `2. Enter the invite code ${group.inviteCode}`,
  ].join("\n");
}

// Opens the phone's share menu (WhatsApp, Signal, …) with the invite message.
export async function shareInvite(group: Group): Promise<void> {
  try {
    await Share.share({ message: inviteMessage(group) });
  } catch {
    // Nothing to tell the user: the code is shown on screen and can be typed instead.
  }
}
