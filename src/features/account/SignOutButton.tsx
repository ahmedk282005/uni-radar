import { Alert, Pressable, StyleSheet, Text } from "react-native";

import { signOutHere } from "./sign-out-here";

export function SignOutButton() {

  async function handlePress() {
    try {
      await signOutHere();
    } catch (e) {
      Alert.alert("Couldn't sign out", e instanceof Error ? e.message : "Please try again.");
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
