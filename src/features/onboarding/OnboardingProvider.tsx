import "expo-sqlite/localStorage/install";

import { createContext, useContext, useState, type ReactNode } from "react";

// Set once the welcome pages have been seen on this phone; they don't come back after signing out.
const INTRO_SEEN_KEY = "uni-radar.intro-seen";

export type AuthMode = "sign-in" | "sign-up";

type OnboardingState = {
  introSeen: boolean;
  // Which form the sign-in screen opens with: whatever the person picked on the last welcome page.
  startMode: AuthMode;
  finishIntro: (mode: AuthMode) => void;
};

const OnboardingContext = createContext<OnboardingState | null>(null);

// A context rather than a plain storage read, so finishing the intro re-renders the root layout,
// whose screen guards depend on it.
export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [introSeen, setIntroSeen] = useState(() => localStorage.getItem(INTRO_SEEN_KEY) === "yes");
  const [startMode, setStartMode] = useState<AuthMode>("sign-in");

  function finishIntro(mode: AuthMode) {
    localStorage.setItem(INTRO_SEEN_KEY, "yes");
    setStartMode(mode);
    setIntroSeen(true);
  }

  return (
    <OnboardingContext.Provider value={{ introSeen, startMode, finishIntro }}>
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
