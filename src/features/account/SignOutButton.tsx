import { StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { showMessage } from "@/lib/dialogs";

import { signOutHere } from "./sign-out-here";

export function SignOutButton() {
  async function handlePress() {
    try {
      await signOutHere();
    } catch (e) {
      showMessage("Couldn't sign out", e instanceof Error ? e.message : "Please try again.");
    }
  }

  return (
    <View style={styles.row}>
      <Button title="Sign out" variant="plain" onPress={handlePress} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 4, alignItems: "flex-start" },
  button: { paddingHorizontal: 12 },
});
