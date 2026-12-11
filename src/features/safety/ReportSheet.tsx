import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Sheet } from "@/components/ui/Sheet";
import { TextField } from "@/components/ui/TextField";
import { haptic } from "@/lib/haptics";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";

import { confirmBlock } from "./confirm-block";
import { MAX_REPORT_DETAILS, REPORT_REASONS, sendReport, type ReportReason, type ReportTarget } from "./safety-api";
import { safetyStrings } from "./strings";

// Report a person or a plan (#173): a reason, optional words, then "Thanks" with "Also block"
// for a person. Rendered only while open, so every opening starts empty.
export function ReportSheet({ target, onClose, onBlocked }: { target: ReportTarget; onClose: () => void; onBlocked?: () => void }) {
  const s = useStrings(safetyStrings);
  const common = useStrings(commonStrings);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSent, setIsSent] = useState(false);

  const labels: Record<ReportReason, string> = {
    // A person also has a photo (#321); a plan only a title.
    offensive: target.kind === "person" ? s.reasonOffensivePerson : s.reasonOffensive,
    harassment: s.reasonHarassment,
    spam: s.reasonSpam,
    other: s.reasonOther,
  };

  async function send() {
    if (reason === null) return;
    setIsSending(true);
    setError(null);
    try {
      await sendReport(target, reason, details);
      haptic("success");
      setIsSent(true);
    } catch (e) {
      haptic("error");
      setError(e instanceof Error ? e.message : common.somethingWentWrong);
    } finally {
      setIsSending(false);
    }
  }

  if (isSent) {
    return (
      <Sheet isOpen onClose={onClose} title={s.reportSent}>
        <AppText>{s.reportSentText}</AppText>
        {target.kind === "person" && (
          <Button
            title={s.alsoBlock(target.name)}
            variant="danger"
            style={styles.button}
            onPress={() =>
              confirmBlock(target.id, target.name, () => {
                onBlocked?.();
                onClose();
              })
            }
          />
        )}
        <Button title={common.close} variant="secondary" onPress={onClose} style={styles.button} />
      </Sheet>
    );
  }

  return (
    <Sheet
      isOpen
      onClose={onClose}
      title={target.kind === "person" ? s.reportPerson(target.name) : s.reportPlan}
      subtitle={s.reportSubtitle}
    >
      <AppText variant="bodyStrong">{s.whatsWrong}</AppText>
      <View style={styles.reasons}>
        {REPORT_REASONS.map((option) => (
          <Chip key={option} label={labels[option]} isSelected={reason === option} onPress={() => setReason(option)} />
        ))}
      </View>
      <TextField
        label={s.detailsLabel}
        value={details}
        onChangeText={setDetails}
        multiline
        maxLength={MAX_REPORT_DETAILS}
        textAlignVertical="top"
        style={styles.input}
      />
      {error !== null && (
        <AppText variant="caption" tone="danger">
          {error}
        </AppText>
      )}
      <Button title={s.sendReport} onPress={send} loading={isSending} disabled={reason === null} style={styles.button} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  reasons: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  input: { minHeight: 90 },
  button: { marginTop: 6 },
});
