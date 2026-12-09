import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/Button";

import { FeedbackSheet } from "./FeedbackSheet";
import { useStrings } from "@/lib/i18n/strings";
import { feedbackStrings } from "./strings";

// The permanent way to send feedback, also after the radar card was closed.
export function FeedbackRow() {
  const s = useStrings(feedbackStrings);
  const [isOpen, setIsOpen] = useState(false);
  return (
    <View style={styles.row}>
      <Button title={s.sendFeedback} variant="secondary" onPress={() => setIsOpen(true)} style={styles.button} />
      {isOpen && <FeedbackSheet onClose={() => setIsOpen(false)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { padding: 16, gap: 12 },
  button: { alignSelf: "flex-start" },
});
