import { useState } from "react";
import type { ViewStyle } from "react-native";

import { Button } from "@/components/ui/Button";
import type { Group } from "@/features/groups/types";
import type { RadarFilter } from "@/features/presence/radar";

import { NewPlanSheet } from "./NewPlanSheet";

type PlanButtonProps = {
  groups: Group[];
  filter: RadarFilter;
  onPosted: () => Promise<void>;
  style?: ViewStyle;
};

// The one obvious way to start a plan, near the top of the radar. Testers didn't find the old
// "Something else…" chip at the end of a sideways row below the fold (#13); the quick ideas
// now live inside the sheet.
export function PlanButton({ groups, filter, onPosted, style }: PlanButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (groups.length === 0) {
    return null;
  }

  return (
    <>
      <Button title="Plan something" onPress={() => setIsOpen(true)} style={style} />
      {/* Created when opened, so it starts empty and on the filtered group every time. */}
      {isOpen && (
        <NewPlanSheet
          isOpen
          onClose={() => setIsOpen(false)}
          groups={groups}
          initialGroupId={filter === "all" ? groups[0].id : filter}
          initialTitle=""
          onPosted={onPosted}
        />
      )}
    </>
  );
}
