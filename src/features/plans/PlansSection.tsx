import { useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";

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
};

// Current plans of your groups: the step from "who's here" to actually meeting up. Right under the
// radar's headline (#300), so they're seen without scrolling. New plans start from "+ New plan"
// next to the heading (#73), the only plan button (#83). Two or more plans slide sideways, the
// next one peeking in (design "Sonar", Dec 11): five plans no longer push everything down.
export function PlansSection({
  plans,
  groups,
  now,
  myId,
  names,
  error,
  onChanged,
  tip,
}: PlansSectionProps) {
  const s = useStrings(planStrings);
  const { width } = useWindowDimensions();
  const [isComposing, setIsComposing] = useState(false);
  // Every current plan, whichever filter the radar is on: plans belong to groups, not to filters.
  const shown = sortPlans(plans.filter((plan) => isPlanCurrent(plan, now)));
  const groupName = (id: number) => groups.find((group) => group.id === id)?.name ?? null;
  const canPlan = groups.length > 0;
  const startPlan = () => setIsComposing(true);
  const isRow = shown.length >= 2;
  // Most of the page's width (a 520 pt column on the web), so a bit of the next plan shows.
  const cardWidth = Math.round((Math.min(width, 520) - 40) * 0.88);
  const card = (plan: Plan) => (
    <PlanCard
      plan={plan}
      now={now}
      myId={myId}
      names={names}
      groupName={groups.length > 1 ? groupName(plan.groupId) : null}
      group={groups.find((group) => group.id === plan.groupId) ?? null}
      onChanged={onChanged}
    />
  );

  return (
    <View>
      <SectionTitle title={s.plans} action={canPlan ? <NewPlanAction onPress={startPlan} /> : undefined} />
      <View style={styles.list}>
        {tip}
        {/* New plans fade in, plans that end or are called off fade out (#66). */}
        {isRow ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={cardWidth + ROW_GAP}
            decelerationRate="fast"
            style={styles.row}
            contentContainerStyle={styles.rowContent}
          >
            <AnimatedList>
              {shown.map((plan) => (
                <AnimatedListItem key={plan.id} style={{ width: cardWidth }}>
                  {card(plan)}
                </AnimatedListItem>
              ))}
            </AnimatedList>
          </ScrollView>
        ) : (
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
              <AnimatedListItem key={plan.id}>{card(plan)}</AnimatedListItem>
            ))}
          </AnimatedList>
        )}
        {error !== null && (
          <AppText variant="caption" tone="danger">
            {error}
          </AppText>
        )}
      </View>
      {/* Created when opened, so it starts empty every time. */}
      {isComposing && (
        <NewPlanSheet
          isOpen
          onClose={() => setIsComposing(false)}
          groups={groups}
          initialGroupId={groups[0].id}
          initialTitle=""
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

const ROW_GAP = 12;

const styles = StyleSheet.create({
  list: { gap: 12 },
  // Edge to edge, so cards slide in from the screen's edge, not from the page margin.
  row: { marginHorizontal: -20 },
  rowContent: { paddingHorizontal: 20, gap: ROW_GAP },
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
