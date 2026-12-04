import { Pressable, StyleSheet, Text } from "react-native";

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
    <Pressable onPress={handlePress} hitSlop={8} accessibilityRole="button">
      <Text style={styles.label}>Sign out</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  label: {
    color: "#1a73e8",
    fontSize: 16,
  },
});
