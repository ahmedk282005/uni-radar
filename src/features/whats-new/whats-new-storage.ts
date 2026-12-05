import "@/lib/install-local-storage";

import { Platform } from "react-native";

import type { TourPlatform } from "./tours";

// The newest tour this phone has shown. Kept after signing out, like the intro and the tips.
const SEEN_KEY = "uni-radar.whats-new-seen";

export function readSeenTour(): string | null {
  return localStorage.getItem(SEEN_KEY);
}

export function rememberTourSeen(id: string): void {
  localStorage.setItem(SEEN_KEY, id);
}

// The web version counts as its own platform: it's what iPhones use until the iOS app.
export const TOUR_PLATFORM: TourPlatform =
  Platform.OS === "web" ? "web" : Platform.OS === "ios" ? "ios" : "android";
