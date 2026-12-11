import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import type { Group } from "@/features/groups/types";
import { ReportSheet } from "@/features/safety/ReportSheet";
import { safetyStrings } from "@/features/safety/strings";
import { confirmAction } from "@/lib/dialogs";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { myAnswer, planSummary, planTimeLabel } from "./plan-display";
import { answerPlan, deletePlan } from "./plans-api";
import { sharePlan } from "./share-plan";
import { planStrings } from "./strings";
import type { Plan, PlanAnswer } from "./types";

type PlanCardProps = {
  plan: Plan;
  now: Date;
  myId: string | null;
  names: Map<string, string>;
  // Shown with two or more groups, where it isn't obvious which group a plan is for.
  groupName: string | null;
  // The plan's group, for its invite code when sharing. Null while the groups are still loading.
  group: Group | null;
  onChanged: () => Promise<void>;
};

// One plan on the radar, kept short (#300): what and when on top, who asked and who's in under it,
// then "I'm in" / "Not today". Share, Report and Call off are rarer, so they sit behind "⋯".
export function PlanCard({ plan, now, myId, names, groupName, group, onChanged }: PlanCardProps) {
  const { colors } = useTheme();
  const [busy, setBusy] = useState<PlanAnswer | "delete" | null>(null);
  const s = useStrings(planStrings);
  const common = useStrings(commonStrings);
  const [error, setError] = useState<string | null>(null);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const answer = myAnswer(plan, myId);
  const isMine = plan.createdBy === myId;
  const time = planTimeLabel(plan.startsAt, now);
  const summary = [planSummary(plan, names, myId), groupName].filter(Boolean).join(" · ");

  async function run(what: PlanAnswer | "delete", action: () => Promise<void>) {
    setBusy(what);
    setError(null);
    try {
      await action();
      await onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : common.somethingWentWrong);
    } finally {
      setBusy(null);
    }
  }

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.header}>
        <View style={styles.flex}>
          <AppText variant="label" tone="primary">
            {time}
          </AppText>
          <AppText variant="heading" style={styles.title} numberOfLines={2}>
            {plan.title}
          </AppText>
        </View>
        <Pressable
          onPress={() => setIsMoreOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={s.moreFor(plan.title)}
          hitSlop={4}
          style={({ pressed }) => [styles.more, { backgroundColor: colors.surfaceMuted }, pressed && styles.pressed]}
        >
          <Icon name={{ ios: "ellipsis", android: "more_horiz" }} size={20} color={colors.text} />
        </Pressable>
      </View>
      <AppText variant="caption" style={styles.summary}>
        {summary}
      </AppText>

      {/* Your own plan needs no answer: everything about it is behind "⋯". */}
      {!isMine && (
        <View style={styles.actions}>
          <Button
            title={answer === "in" ? s.youreIn : s.imIn}
            variant={answer === "in" ? "primary" : "secondary"}
            style={styles.answer}
            loading={busy === "in"}
            disabled={busy !== null || answer === "in"}
            onPress={() => run("in", () => answerPlan(plan.id, "in"))}
          />
          <Button
            title={answer === "out" ? s.notTodayChosen : s.notToday}
            variant="secondary"
            style={styles.answer}
            loading={busy === "out"}
            disabled={busy !== null || answer === "out"}
            onPress={() => run("out", () => answerPlan(plan.id, "out"))}
          />
        </View>
      )}
      {error !== null && (
        <AppText variant="caption" tone="danger" style={styles.error}>
          {error}
        </AppText>
      )}

      {isMoreOpen && (
        <PlanMoreSheet
          plan={plan}
          group={group}
          isMine={isMine}
          onClose={() => setIsMoreOpen(false)}
          onCallOff={() => run("delete", () => deletePlan(plan.id))}
        />
      )}
    </View>
  );
}

// Behind "⋯": Share (any member, #225), Report (others' plans, #173), Call off (your own plan).
function PlanMoreSheet({
  plan,
  group,
  isMine,
  onClose,
  onCallOff,
}: {
  plan: Plan;
  group: Group | null;
  isMine: boolean;
  onClose: () => void;
  onCallOff: () => void;
}) {
  const s = useStrings(planStrings);
  const safety = useStrings(safetyStrings);
  const [isReporting, setIsReporting] = useState(false);

  function confirmCallOff() {
    confirmAction({
      title: s.callOffTitle(plan.title),
      message: s.callOffMessage,
      confirmLabel: s.callOff,
      isDestructive: true,
      onConfirm: () => {
        onClose();
        onCallOff();
      },
    });
  }

  return (
    <Sheet isOpen onClose={onClose} title={plan.title}>
      <View style={styles.sheetActions}>
        {/* Any member can share: it's the group's invite, which every member can already send. */}
        {group !== null && (
          <Button
            title={s.share}
            variant="secondary"
            accessibilityLabel={s.sharePlan(plan.title)}
            onPress={() => void sharePlan(plan, group).then(onClose)}
          />
        )}
        {isMine ? (
          <Button title={s.callOff} variant="danger" onPress={confirmCallOff} />
        ) : (
          <Button title={safety.report} variant="danger" accessibilityLabel={safety.reportPlan} onPress={() => setIsReporting(true)} />
        )}
      </View>
      {isReporting && (
        <ReportSheet
          target={{ kind: "plan", id: plan.id, title: plan.title }}
          onClose={() => {
            setIsReporting(false);
            onClose();
          }}
        />
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth },
  header: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  title: { marginTop: 2 },
  // 36 pt circle, 44 pt to touch with the hitSlop.
  more: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", marginTop: -4, marginRight: -4 },
  pressed: { opacity: 0.6 },
  summary: { marginTop: 4 },
  actions: { flexDirection: "row", gap: 10, marginTop: 12 },
  flex: { flex: 1 },
  // Less side padding than a usual button: "Heute nicht" stays on one line in a sliding card.
  answer: { flex: 1, paddingHorizontal: 10 },
  error: { marginTop: 8 },
  sheetActions: { gap: 10 },
});
