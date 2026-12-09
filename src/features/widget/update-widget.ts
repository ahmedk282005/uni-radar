import { getSignedInUserId } from "@/features/auth/auth-api";
import { fetchMyGroups } from "@/features/groups/groups-api";
import { fetchRadarMembers } from "@/features/presence/fetch-members";
import { buildRadarView, type RadarMember } from "@/features/presence/radar";
import { strings } from "@/lib/i18n/strings";
import { withTimeout } from "@/lib/with-timeout";

import { HAS_HOME_SCREEN_WIDGET, showOnHomeScreenWidget } from "./home-screen-widget";
import { widgetStrings } from "./strings";
import { friendsAtUniContent, signedOutContent } from "./widget-content";

// A background run must not spend its few seconds waiting for a request that hangs.
const REQUEST_TIMEOUT_MS = 8000;
const OFFLINE = "no answer from the server (offline?)";

// The widget counts the people you know at uni, as the radar does: your friends and everyone in
// your groups, you not included, the 12-hour rule applied. Never people you don't know (#122).
export function showFriendsOnWidget(members: RadarMember[], myId: string | null, now: Date): void {
  if (!HAS_HOME_SCREEN_WIDGET) {
    return;
  }
  const count = buildRadarView(members, [], "everyone", myId, now).hereCount.all;
  showOnHomeScreenWidget(friendsAtUniContent(count, now, strings(widgetStrings)));
}

// After signing out, the next person holding the phone mustn't see the old account's number.
export function showSignedOutOnWidget(): void {
  showOnHomeScreenWidget(signedOutContent(strings(widgetStrings)));
}

// For the background re-check (every 15 minutes or later, while automatic detection is on):
// the only time the app runs by itself, so the widget's number doesn't wait for the app to
// be opened. Loads what the radar loads. Never throws; on any failure the widget keeps
// what it shows, with its "Updated" time saying how old that is.
export async function refreshWidgetInBackground(): Promise<void> {
  if (!HAS_HOME_SCREEN_WIDGET) {
    return;
  }
  try {
    const userId = await withTimeout(getSignedInUserId(), REQUEST_TIMEOUT_MS, OFFLINE);
    if (userId === null) {
      showSignedOutOnWidget();
      return;
    }
    const groups = await withTimeout(fetchMyGroups(), REQUEST_TIMEOUT_MS, OFFLINE);
    // Groups and friends (#98), loaded the way the radar loads them.
    const members = await withTimeout(
      fetchRadarMembers(groups.map((group) => group.id), userId),
      REQUEST_TIMEOUT_MS,
      OFFLINE,
    );
    showFriendsOnWidget(members, userId, new Date());
  } catch {
    // Offline or the server didn't answer: the next run tries again.
  }
}
