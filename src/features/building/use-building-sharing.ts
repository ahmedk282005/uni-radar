import { useCallback, useSyncExternalStore } from "react";

import { isBuildingSharingOn, subscribeBuildingSharing } from "./building-storage";

// "Show my building" as it is now, updated wherever it's changed (Settings switch or the
// radar's card), so every screen showing it agrees without a restart.
export function useBuildingSharing(userId: string): boolean {
  const read = useCallback(() => isBuildingSharingOn(userId), [userId]);
  return useSyncExternalStore(subscribeBuildingSharing, read);
}
