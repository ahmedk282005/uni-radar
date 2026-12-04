import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Chip } from "@/components/ui/Chip";
import type { Group } from "@/features/groups/types";
import type { RadarFilter } from "@/features/presence/radar";

import { NewPlanSheet } from "./NewPlanSheet";
import { isPlanCurrent, PLAN_IDEAS, sortPlans } from "./plan-display";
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

// Current plans of the shown groups, and one-tap ways to start one: the step from "who's here"
// to actually meeting up.
export function PlansSection({ plans, groups, filter, now, myId, names, error, onChanged }: PlansSectionProps) {
  // The sheet is created when opened, so it starts from the idea tapped and the filtered group.
  const [newPlanTitle, setNewPlanTitle] = useState<string | null>(null);

  const shown = sortPlans(
    plans.filter((plan) => isPlanCurrent(plan, now) && (filter === "all" || plan.groupId === filter)),
  );
  const groupName = (id: number) => groups.find((group) => group.id === id)?.name ?? null;

  return (
    <View style={styles.section}>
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

      <AppText variant="label" style={styles.askLabel}>
        Ask who's up for…
      </AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroller} contentContainerStyle={styles.ideas}>
        {PLAN_IDEAS.map((idea) => (
          <Chip key={idea} label={idea} onPress={() => setNewPlanTitle(idea)} />
        ))}
        <Chip label="Something else…" onPress={() => setNewPlanTitle("")} />
      </ScrollView>

      {newPlanTitle !== null && (
        <NewPlanSheet
          isOpen
          onClose={() => setNewPlanTitle(null)}
          groups={groups}
          initialGroupId={filter === "all" ? groups[0].id : filter}
          initialTitle={newPlanTitle}
          onPosted={onChanged}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  askLabel: { marginTop: 4, marginHorizontal: 4 },
  scroller: { marginHorizontal: -20 },
  ideas: { gap: 8, paddingHorizontal: 20 },
});
