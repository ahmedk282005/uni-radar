import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { TextField } from "@/components/ui/TextField";
import { Toggle } from "@/components/ui/Toggle";

import { MAX_FEEDBACK_LENGTH, validateFeedback } from "./feedback";
import { sendFeedback } from "./feedback-api";

type FeedbackSheetProps = {
  onClose: () => void;
};

// The text box for beta feedback. Rendered only while open, so every opening starts empty.
export function FeedbackSheet({ onClose }: FeedbackSheetProps) {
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
      setError(e instanceof Error ? e.message : "Couldn't send your feedback.");
    } finally {
      setIsSending(false);
    }
  }

  if (isSent) {
    return (
      <Sheet isOpen onClose={onClose} title="Thank you!">
        <AppText variant="body">
          {anonymous
            ? "Got it. Every message is read, and this one will help make Campus Radar better."
            : "Got it. Every message is read, and I might come back to you with a question."}
        </AppText>
        <Button title="Close" onPress={onClose} style={styles.button} />
      </Sheet>
    );
  }

  return (
    <Sheet
      isOpen
      onClose={onClose}
      title="Send feedback"
      subtitle="Bugs, ideas, features you'd like, anything that confused you: it all helps."
    >
      <TextField
        accessibilityLabel="Your feedback"
        value={message}
        onChangeText={setMessage}
        placeholder="e.g. It said I'm not at uni while I was in the library"
        multiline
        maxLength={MAX_FEEDBACK_LENGTH}
        textAlignVertical="top"
        style={styles.input}
      />

      <View style={styles.anonymousRow}>
        <View style={styles.anonymousText}>
          <AppText variant="bodyStrong">Send anonymously</AppText>
          <AppText variant="caption">
            You're beta testers, I know who you are anyway 😄 Don't be shy: with your name I can ask
            follow-up questions.
          </AppText>
        </View>
        <Toggle value={anonymous} onValueChange={setAnonymous} accessibilityLabel="Send anonymously" />
      </View>

      {error !== null && (
        <AppText variant="caption" tone="danger">
          {error}
        </AppText>
      )}

      <Button
        title={anonymous ? "Send anonymously" : "Send with my name"}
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
