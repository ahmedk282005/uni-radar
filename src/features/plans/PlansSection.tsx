import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import type { Group } from "@/features/groups/types";
import type { RadarFilter } from "@/features/presence/radar";

import { isPlanCurrent, sortPlans } from "./plan-display";
import { PlanCard } from "./PlanCard";
import type { Plan } from "./types";

type PlansSectionProps = {
  plans: Plan[];
  groups: Group[];
  filter: RadarFilter;
  now: Date;
  myId: string | null;
  names: Map<string, string>;
  error: string | null;
  onChanged: () => Promise<void>;
};

// Current plans of the shown groups: the step from "who's here" to actually meeting up. New
// plans start from the "Plan something" button at the top of the radar (PlanButton).
export function PlansSection({ plans, groups, filter, now, myId, names, error, onChanged }: PlansSectionProps) {
  const shown = sortPlans(
    plans.filter((plan) => isPlanCurrent(plan, now) && (filter === "all" || plan.groupId === filter)),
  );
  const groupName = (id: number) => groups.find((group) => group.id === id)?.name ?? null;

  return (
    <View style={styles.section}>
      {shown.length === 0 && error === null && (
        <Card>
          <AppText variant="body" tone="muted">
            No plans right now. Tap "Plan something" at the top to ask who's up for Mensa or a coffee.
          </AppText>
        </Card>
      )}
      {shown.map((plan) => (
        <PlanCard
          key={plan.id}
          plan={plan}
          now={now}
          myId={myId}
          names={names}
          groupName={filter === "all" && groups.length > 1 ? groupName(plan.groupId) : null}
          onChanged={onChanged}
        />
      ))}
      {error !== null && (
        <AppText variant="caption" tone="danger">
          {error}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
});
