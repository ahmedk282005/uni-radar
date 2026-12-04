import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";

import { FeedbackSheet } from "./FeedbackSheet";

// The permanent way to send feedback, also after the radar card was closed.
export function FeedbackRow() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <View style={styles.row}>
      <AppText variant="caption">
        Uni Radar is in beta. Bugs, ideas and wishes go straight to the developer.
      </AppText>
      <Button title="Send feedback" variant="secondary" onPress={() => setIsOpen(true)} style={styles.button} />
      {isOpen && <FeedbackSheet onClose={() => setIsOpen(false)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { padding: 16, gap: 12 },
  button: { alignSelf: "flex-start" },
});
