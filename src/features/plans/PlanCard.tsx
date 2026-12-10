import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { PillButton } from "@/components/ui/PillButton";
import type { Group } from "@/features/groups/types";
import { confirmAction } from "@/lib/dialogs";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { myAnswer, planSummary, planTimeLabel } from "./plan-display";
import { ReportSheet } from "@/features/safety/ReportSheet";
import { safetyStrings } from "@/features/safety/strings";

import { answerPlan, deletePlan } from "./plans-api";
import { sharePlan } from "./share-plan";
import { planStrings } from "./strings";
import type { Plan, PlanAnswer } from "./types";

type PlanCardProps = {
  plan: Plan;
  now: Date;
  myId: string | null;
  names: Map<string, string>;
  // Shown unless one group's chip is picked, where it isn't obvious which group a plan is for.
  groupName: string | null;
  // The plan's group, for its invite code when sharing. Null while the groups are still loading.
  group: Group | null;
  onChanged: () => Promise<void>;
};

export function PlanCard({ plan, now, myId, names, groupName, group, onChanged }: PlanCardProps) {
  const { colors } = useTheme();
  const [busy, setBusy] = useState<PlanAnswer | "delete" | null>(null);
  const s = useStrings(planStrings);
  const common = useStrings(commonStrings);
  const [error, setError] = useState<string | null>(null);
  const answer = myAnswer(plan, myId);
  const isMine = plan.createdBy === myId;
  const safety = useStrings(safetyStrings);
  const [isReporting, setIsReporting] = useState(false);
  const time = planTimeLabel(plan.startsAt, now);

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

  function confirmDelete() {
    confirmAction({
      title: s.callOffTitle(plan.title),
      message: s.callOffMessage,
      confirmLabel: s.callOff,
      isDestructive: true,
      onConfirm: () => run("delete", () => deletePlan(plan.id)),
    });
  }

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.header}>
        <AppText variant="label" tone="primary" style={styles.flex}>
          {[time, groupName].filter(Boolean).join(" · ")}
        </AppText>
        {/* Any member can share: it's the group's invite, which every member can already send. */}
        {group !== null && (
          <View style={styles.share}>
            <PillButton
              title={s.share}
              icon={{ ios: "square.and.arrow.up", android: "share" }}
              accessibilityLabel={s.sharePlan(plan.title)}
              onPress={() => void sharePlan(plan, group)}
            />
          </View>
        )}
      </View>
      <AppText variant="title" style={styles.title}>
        {plan.title}
      </AppText>
      <AppText variant="caption">{planSummary(plan, names, myId)}</AppText>

      <View style={styles.actions}>
        {isMine ? (
          <Button
            title={s.callOff}
            variant="secondary"
            style={styles.flex}
            loading={busy === "delete"}
            disabled={busy !== null}
            onPress={confirmDelete}
          />
        ) : (
          <>
            <Button
              title={answer === "in" ? s.youreIn : s.imIn}
              variant={answer === "in" ? "primary" : "secondary"}
              style={styles.flex}
              loading={busy === "in"}
              disabled={busy !== null || answer === "in"}
              onPress={() => run("in", () => answerPlan(plan.id, "in"))}
            />
            <Button
              title={answer === "out" ? s.notTodayChosen : s.notToday}
              variant="secondary"
              style={styles.flex}
              loading={busy === "out"}
              disabled={busy !== null || answer === "out"}
              onPress={() => run("out", () => answerPlan(plan.id, "out"))}
            />
          </>
        )}
      </View>
      {error !== null && (
        <AppText variant="caption" tone="danger" style={styles.error}>
          {error}
        </AppText>
      )}
      {/* #173: plans of other people can be reported. */}
      {!isMine && (
        <Button title={safety.report} variant="plain" onPress={() => setIsReporting(true)} accessibilityLabel={safety.reportPlan} style={styles.report} />
      )}
      {isReporting && <ReportSheet target={{ kind: "plan", id: plan.id, title: plan.title }} onClose={() => setIsReporting(false)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth },
  report: { alignSelf: "flex-end", marginBottom: -8 },
  header: { flexDirection: "row", alignItems: "center", gap: 8 },
  // The pill's 44 pt touch area overlaps the card's padding instead of making the card taller.
  share: { marginVertical: -12, marginRight: -6 },
  title: { marginTop: 4, marginBottom: 2 },
  actions: { flexDirection: "row", gap: 10, marginTop: 14 },
  flex: { flex: 1 },
  error: { marginTop: 8 },
});
