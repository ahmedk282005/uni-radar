import { friendsWidget } from "./FriendsWidget";
import type { FriendsWidgetProps } from "./widget-content";

// Android has the home-screen widget (#29). The iPhone app and the web version use
// home-screen-widget.ts, which does nothing, so they never load expo-widgets.
export const HAS_HOME_SCREEN_WIDGET = true;

// What the widget was last given, so the radar's live updates don't redraw it for nothing.
let lastShown: string | null = null;

// Replaces what the widget shows. Saved on the phone by expo-widgets, so the widget keeps it
// while the app is closed and after a restart.
export function showOnHomeScreenWidget(props: FriendsWidgetProps): void {
  const key = JSON.stringify(props);
  if (key === lastShown) {
    return;
  }
  try {
    friendsWidget.updateSnapshot(props);
    lastShown = key;
  } catch {
    // The widget is extra: it must never break the radar or a background task.
  }
}
