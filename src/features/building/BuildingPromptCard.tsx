import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { checkDetection } from "@/features/geofence/campus-detection";
import type { DetectionState } from "@/features/geofence/detection-state";
import { isGhostModeOnHere } from "@/features/presence/ghost-mode";
import { InfoCard } from "@/components/ui/InfoCard";
import { useOneAtATime } from "@/components/ui/OneAtATime";
import { useStrings } from "@/lib/i18n/strings";

import { afterDismissal, shouldShowBuildingPrompt } from "./building-prompt";
import { loadPromptRecord, setBuildingSharing, storePromptRecord } from "./building-storage";
import { buildingStrings } from "./strings";
import { updateBuilding } from "./update-building";
import { useBuildingSharing } from "./use-building-sharing";

type BuildingPromptCardProps = {
  userId: string;
};

// On the radar: now and then asks people who keep "Show my building" off to turn it on (#202).
// Most people never open that Settings switch, and without buildings the radar and the campus
// map are less useful for everyone. It only shows when it can work (automatic detection is on),
// after "Not now" it stays away for two weeks, and after the third it never returns.
export function BuildingPromptCard({ userId }: BuildingPromptCardProps) {
  const s = useStrings(buildingStrings);
  const [detection, setDetection] = useState<DetectionState | null>(null);
  const [record, setRecord] = useState(() => loadPromptRecord(userId));
  // Follows the Settings switch too, so turning it on there hides the card.
  const isSharingOn = useBuildingSharing(userId);

  useFocusEffect(
    useCallback(() => {
      checkDetection()
        .then(setDetection)
        // Not worth an error on the radar; Settings shows the full state.
        .catch(() => setDetection(null));
    }, []),
  );

  const wantsToShow = shouldShowBuildingPrompt({ isSharingOn, isGhostModeOn: isGhostModeOnHere(), detection, record, now: new Date() });
  // One prompt at a time on the radar (#300).
  const mayShow = useOneAtATime("building", wantsToShow);
  if (!mayShow) {
    return null;
  }

  function turnOn() {
    setBuildingSharing(userId, true);
    // Shares the building at once when on campus. Never throws; a failure is retried with the
    // next detection check, like the switch in Settings.
    void updateBuilding();
  }

  function notNow() {
    const next = afterDismissal(record, new Date());
    storePromptRecord(next);
    setRecord(next);
  }

  return (
    <InfoCard
      title={s.promptTitle}
      text={s.promptText}
      primary={{ label: s.turnOn, onPress: turnOn }}
      secondary={{ label: s.notNow, onPress: notNow }}
    />
  );
}
