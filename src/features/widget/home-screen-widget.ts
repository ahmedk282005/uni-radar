import type { FriendsWidgetProps } from "./widget-content";

// No home-screen widget here: Android uses home-screen-widget.android.ts. The iPhone app gets
// its widget later (#29 started with Android), and a web page can't have one.
export const HAS_HOME_SCREEN_WIDGET = false;

export function showOnHomeScreenWidget(_props: FriendsWidgetProps): void {}
