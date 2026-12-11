import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { firstWanting } from "./one-at-a-time";

type Area = {
  order: readonly string[];
  wanting: ReadonlySet<string>;
  report: (id: string, wants: boolean) => void;
};

const AreaContext = createContext<Area | null>(null);

// Prompts that each decide for themselves whether to show ("Turn on notifications", "Show your
// building", feedback …), of which only one shows at a time (#300): five stacked prompts made the
// radar a wall of cards. `order` says which one wins; the next one appears once it's answered.
export function OneAtATime({ order, children }: { order: readonly string[]; children: ReactNode }) {
  const [wanting, setWanting] = useState<ReadonlySet<string>>(() => new Set());
  const report = useCallback((id: string, wants: boolean) => {
    setWanting((previous) => {
      if (previous.has(id) === wants) return previous;
      const next = new Set(previous);
      if (wants) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);
  return <AreaContext.Provider value={{ order, wanting, report }}>{children}</AreaContext.Provider>;
}

// In a prompt: whether it may show now. `wants` is whether it would show on its own. Outside a
// OneAtATime (e.g. somewhere else in the app) a prompt simply shows when it wants to.
export function useOneAtATime(id: string, wants: boolean): boolean {
  const area = useContext(AreaContext);
  const report = area?.report;
  useEffect(() => {
    if (report === undefined) return;
    report(id, wants);
    // A prompt that goes away (unmounted) hands its turn to the next one.
    return () => report(id, false);
  }, [report, id, wants]);
  if (area === null) return wants;
  return wants && firstWanting(area.order, area.wanting) === id;
}
