import type { SymbolViewProps } from "expo-symbols";

import { IS_WEB } from "@/lib/platform";

export type IntroPage = {
  icon: SymbolViewProps["name"];
  emoji: string;
  title: string;
  text: string;
};

// The welcome pages, in order. Plain data so the wording is easy to find and change.
export const INTRO_PAGES: IntroPage[] = [
  {
    icon: { ios: "dot.radiowaves.left.and.right", android: "radar" },
    emoji: "📡",
    title: "Who's at uni right now?",
    text: "Uni Radar shows which of your friends are on the TUHH campus, so you know who's around for lunch, the library or a coffee.",
  },
  {
    icon: { ios: "lock.shield", android: "shield_lock" },
    emoji: "🔒",
    title: "Your position stays on your phone",
    text: 'Your phone only works out "on campus or not". Friends see "At uni", "Not at uni" or "Hidden", nothing more, and there is no history. Ghost mode hides you whenever you like.',
  },
  {
    icon: { ios: "location.circle", android: "where_to_vote" },
    emoji: "📍",
    title: "Automatic, if you want",
    text: IS_WEB
      ? "On iPhone, the Shortcuts app can change your status when you arrive and leave. Uni Radar shows you how after signing in. You can also switch your status by hand."
      : 'Turn on automatic detection and your status changes when you arrive and leave, even with the app closed. It needs location access "Allow all the time". You can also switch your status by hand.',
  },
];
