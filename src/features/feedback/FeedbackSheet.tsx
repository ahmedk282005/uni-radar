import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { TextField } from "@/components/ui/TextField";
import { Toggle } from "@/components/ui/Toggle";

import { MAX_FEEDBACK_LENGTH, validateFeedback } from "./feedback";
import { sendFeedback } from "./feedback-api";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { feedbackStrings } from "./strings";

type FeedbackSheetProps = {
  onClose: () => void;
};

// The text box for beta feedback. Rendered only while open, so every opening starts empty.
export function FeedbackSheet({ onClose }: FeedbackSheetProps) {
  const s = useStrings(feedbackStrings);
  const common = useStrings(commonStrings);
  const [message, setMessage] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSent, setIsSent] = useState(false);

  async function handleSend() {
    const problem = validateFeedback(message);
    if (problem !== null) {
      setError(problem);
      return;
    }
    setError(null);
    setIsSending(true);
    try {
      await sendFeedback(message, anonymous);
      setIsSent(true);
    } catch (e) {
      // The text stays in the box, so nothing is lost when the connection is bad.
      setError(e instanceof Error ? e.message : s.couldNotSend);
    } finally {
      setIsSending(false);
    }
  }

  if (isSent) {
    return (
      <Sheet isOpen onClose={onClose} title={s.thankYou}>
        <AppText variant="body">
          {anonymous ? s.gotItAnonymous : s.gotItNamed}
        </AppText>
        <Button title={common.close} onPress={onClose} style={styles.button} />
      </Sheet>
    );
  }

  return (
    <Sheet
      isOpen
      onClose={onClose}
      title={s.sendFeedback}
      subtitle={s.sendFeedbackSubtitle}
    >
      <TextField
        accessibilityLabel={s.yourFeedback}
        value={message}
        onChangeText={setMessage}
        placeholder={s.placeholder}
        multiline
        maxLength={MAX_FEEDBACK_LENGTH}
        textAlignVertical="top"
        style={styles.input}
      />

      <View style={styles.anonymousRow}>
        <View style={styles.anonymousText}>
          <AppText variant="bodyStrong">{s.sendAnonymously}</AppText>
          <AppText variant="caption">
            {s.anonymousNote}
          </AppText>
        </View>
        <Toggle value={anonymous} onValueChange={setAnonymous} accessibilityLabel={s.sendAnonymously} />
      </View>

      {error !== null && (
        <AppText variant="caption" tone="danger">
          {error}
        </AppText>
      )}

      <Button
        title={anonymous ? s.sendAnonymously : s.sendWithName}
        onPress={handleSend}
        loading={isSending}
        disabled={message.trim() === ""}
        style={styles.button}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 140 },
  anonymousRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 4 },
  anonymousText: { flex: 1, gap: 2 },
  button: { marginTop: 6 },
});
