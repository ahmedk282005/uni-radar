// What the home-screen widget shows (#29): only how many friends are at uni and when that was
// checked. A home screen is seen by anyone near the phone, so no names (the owner's choice:
// names only ever as an opt-in, later).
//
// Relative imports only, here and in FriendsWidget.tsx: the Android build evaluates these files
// on its own (expo-widgets' layout registry) with a bundler that knows nothing of the "@/"
// shortcut and turns every package into an empty module.
import { darkColors, lightColors, type ThemeColors } from "../../theme/colors";
import { formatTime } from "../../lib/time";

import type { WidgetTexts } from "./strings";

// Must match the widget's name in plugins/with-home-screen-widget.js: Android finds the widget
// by it (its provider class is called FriendsAtUniProvider).
export const WIDGET_NAME = "FriendsAtUni";

export type WidgetColors = {
  background: string;
  text: string;
  muted: string;
  // The number, in the radar's "at uni" colour.
  count: string;
};

// Everything the widget draws. Plain strings, because the widget runs in its own small
// JavaScript engine that only gets these props (no dates, no imports, no app code).
export type FriendsWidgetProps = {
  // "3", or "" when there's no number to show (nobody there, signed out).
  count: string;
  label: string;
  // "Updated Tue 14:05", or "".
  detail: string;
  // Both modes, because the widget follows the phone's dark mode by itself.
  light: WidgetColors;
  dark: WidgetColors;
};

function widgetColors(colors: ThemeColors): WidgetColors {
  return { background: colors.surface, text: colors.text, muted: colors.textMuted, count: colors.here };
}

const COLORS = { light: widgetColors(lightColors), dark: widgetColors(darkColors) };

// "Updated Tue 14:05". The widget can't redraw itself as time passes, so "today" would turn
// into a lie overnight; a weekday stays true when the phone hasn't updated it for a while.
export function updatedLabel(at: Date, texts: WidgetTexts): string {
  return texts.updated(at.getDay(), formatTime(at));
}

// The same words as the radar's headline (radarHeadline in presence/radar.ts), with the number
// split off so the widget can show it big. In the app's language when it's saved: the widget
// keeps it until the next refresh.
export function friendsAtUniContent(count: number, updatedAt: Date, texts: WidgetTexts): FriendsWidgetProps {
  const detail = updatedLabel(updatedAt, texts);
  if (count === 0) {
    return { count: "", label: texts.nobodyAtUniYet, detail, ...COLORS };
  }
  return { count: String(count), label: texts.friendsAtUni(count), detail, ...COLORS };
}

// Before the app has run once after installing, and after signing out: nothing about anyone,
// just what to do.
export function signedOutContent(texts: WidgetTexts): FriendsWidgetProps {
  return { count: "", label: texts.openToSee, detail: "", ...COLORS };
}
