import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AnimatedList, AnimatedListItem } from "@/components/ui/AnimatedList";
import { AppText } from "@/components/ui/AppText";
import { SectionTitle } from "@/components/ui/Card";
import type { Group } from "@/features/groups/types";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { NewPlanSheet } from "./NewPlanSheet";
import { isPlanCurrent, sortPlans } from "./plan-display";
import { PlanCard } from "./PlanCard";
import { planStrings } from "./strings";
import type { Plan } from "./types";

type PlansSectionProps = {
  plans: Plan[];
  groups: Group[];
  now: Date;
  myId: string | null;
  names: Map<string, string>;
  error: string | null;
  onChanged: () => Promise<void>;
  // The coach tip that explains "+ New plan", drawn right under the heading.
  tip?: ReactNode;
  // "lunch" when the app was opened from "Who's coming to lunch?" under the 11:00 Mensa reminder
  // (#219): "+ New plan" opens with Mensa in an hour, ready to post.
  startWith?: "lunch" | null;
  // Called when that sheet closes, so it doesn't open again.
  onStartHandled?: () => void;
};

// A lunch plan made from the 11:00 reminder starts in an hour: 12:00, when most people go.
const LUNCH_PLAN_MINUTES = 60;

// Current plans of your groups: the step from "who's here" to actually meeting up. Right under the
// radar's headline (#300), so they're seen without scrolling. New plans start from "+ New plan"
// next to the heading (#73), the only plan button (#83).
export function PlansSection({
  plans,
  groups,
  now,
  myId,
  names,
  error,
  onChanged,
  tip,
  startWith = null,
  onStartHandled,
}: PlansSectionProps) {
  const s = useStrings(planStrings);
  const [isComposing, setIsComposing] = useState(false);
  // Every current plan, whichever filter the radar is on: plans belong to groups, not to filters.
  const shown = sortPlans(plans.filter((plan) => isPlanCurrent(plan, now)));
  const groupName = (id: number) => groups.find((group) => group.id === id)?.name ?? null;
  const canPlan = groups.length > 0;
  const startPlan = () => setIsComposing(true);
  // Worked out while drawing rather than copied into state, so the sheet opens with the radar.
  // "Mensa" is the same word in both languages (and one of the plan ideas).
  const isLunchRequested = startWith === "lunch" && canPlan && !isComposing;
  const closeComposer = () => {
    setIsComposing(false);
    onStartHandled?.();
  };

  return (
    <View>
      <SectionTitle title={s.plans} action={canPlan ? <NewPlanAction onPress={startPlan} /> : undefined} />
      <View style={styles.list}>
        {tip}
        {/* New plans fade in, plans that end or are called off fade out (#66). */}
        <AnimatedList>
          {shown.length === 0 && error === null && (
            // One quiet line, no card: an empty box this high on the radar would only take room.
            <AnimatedListItem key="none">
              <AppText variant="caption" style={styles.none}>
                {s.noPlans}
              </AppText>
            </AnimatedListItem>
          )}
          {shown.map((plan) => (
            <AnimatedListItem key={plan.id}>
              <PlanCard
                plan={plan}
                now={now}
                myId={myId}
                names={names}
                groupName={groups.length > 1 ? groupName(plan.groupId) : null}
                group={groups.find((group) => group.id === plan.groupId) ?? null}
                onChanged={onChanged}
              />
            </AnimatedListItem>
          ))}
        </AnimatedList>
        {error !== null && (
          <AppText variant="caption" tone="danger">
            {error}
          </AppText>
        )}
      </View>
      {/* Created when opened, so it starts empty every time. */}
      {(isComposing || isLunchRequested) && (
        <NewPlanSheet
          isOpen
          onClose={closeComposer}
          groups={groups}
          initialGroupId={groups[0].id}
          initialTitle={isLunchRequested ? s.idea2 : ""}
          initialMinutes={isLunchRequested ? LUNCH_PLAN_MINUTES : 0}
          onPosted={onChanged}
        />
      )}
    </View>
  );
}

// "+ New plan": a small pill, but a full 44 pt touch target around it.
function NewPlanAction({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  const s = useStrings(planStrings);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={s.newPlan}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
    >
      <View style={[styles.pill, { backgroundColor: colors.accentSoft }]}>
        <Icon name={{ ios: "plus", android: "add" }} size={18} color={colors.primary} />
        <AppText variant="caption" tone="primary" style={styles.pillText}>
          {s.newPlan}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  none: { marginHorizontal: 4 },
  action: { minHeight: 44, justifyContent: "center" },
  pressed: { opacity: 0.7 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingLeft: 10,
    paddingRight: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  pillText: { fontWeight: "700" },
});
