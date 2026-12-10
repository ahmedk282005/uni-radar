import { useCallback, useState } from "react";

import { fetchEarlyBird } from "./early-bird-api";

// Early bird (#284): the id of today's early bird if you may know it. Loaded with the radar.
export function useEarlyBird(): { earlyBirdId: string | null; refresh: () => Promise<void> } {
  const [earlyBirdId, setEarlyBirdId] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    setEarlyBirdId(await fetchEarlyBird());
  }, []);
  return { earlyBirdId, refresh };
}
