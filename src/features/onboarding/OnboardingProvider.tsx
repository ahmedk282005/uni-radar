import "@/lib/install-local-storage";

import { createContext, useContext, useState, type ReactNode } from "react";

import { ALL_TIPS_SEEN, parseSeenTips, type TipId } from "./coach-tips";

// Set once the welcome pages have been seen on this phone; they don't come back after signing out.
const INTRO_SEEN_KEY = "uni-radar.intro-seen";
// The radar tips seen on this phone (coach-tips.ts). Like the intro, kept after signing out.
const TIPS_SEEN_KEY = "uni-radar.tips-seen";

export type AuthMode = "sign-in" | "sign-up";

type OnboardingState = {
  introSeen: boolean;
  // Which form the sign-in screen opens with: whatever the person picked on the last welcome page.
  startMode: AuthMode;
  finishIntro: (mode: AuthMode) => void;
  tipsSeen: TipId[];
  markTipSeen: (id: TipId) => void;
  skipTips: () => void;
  // "Show the tips again" on the How Campus Radar works page.
  resetTips: () => void;
};

const OnboardingContext = createContext<OnboardingState | null>(null);

// A context rather than a plain storage read, so finishing the intro re-renders the root layout,
// whose screen guards depend on it.
export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [introSeen, setIntroSeen] = useState(() => localStorage.getItem(INTRO_SEEN_KEY) === "yes");
  const [startMode, setStartMode] = useState<AuthMode>("sign-in");
  const [tipsSeen, setTipsSeen] = useState(() => parseSeenTips(localStorage.getItem(TIPS_SEEN_KEY)));

  function saveTips(ids: TipId[]) {
    localStorage.setItem(TIPS_SEEN_KEY, JSON.stringify(ids));
    setTipsSeen(ids);
  }

  function finishIntro(mode: AuthMode) {
    localStorage.setItem(INTRO_SEEN_KEY, "yes");
    setStartMode(mode);
    setIntroSeen(true);
  }

  return (
    <OnboardingContext.Provider
      value={{
        introSeen,
        startMode,
        finishIntro,
        tipsSeen,
        markTipSeen: (id) => saveTips(tipsSeen.includes(id) ? tipsSeen : [...tipsSeen, id]),
        skipTips: () => saveTips(ALL_TIPS_SEEN),
        resetTips: () => saveTips([]),
      }}
    >
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding(): OnboardingState {
  const value = useContext(OnboardingContext);
  if (value === null) {
    throw new Error("useOnboarding must be used inside <OnboardingProvider>.");
  }
  return value;
}
