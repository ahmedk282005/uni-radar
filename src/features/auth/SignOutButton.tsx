import { Alert, Pressable, StyleSheet, Text } from "react-native";

import { stopCampusDetection } from "@/features/geofence/campus-detection";
import { clearLastEvent } from "@/features/geofence/last-event-storage";

import { signOut } from "./auth-api";

// Shown in the header of the main screen.
export function SignOutButton() {
  async function handlePress() {
    try {
      // A signed-out phone shouldn't be watching for the campus at all, and the next person to
      // sign in shouldn't see this user's last event.
      await stopCampusDetection();
      clearLastEvent();
    } catch {
      // Signing out matters more, and without a session the task saves nothing anyway.
    }

    try {
      await signOut();
    } catch (e) {
      Alert.alert("Couldn't sign out", e instanceof Error ? e.message : "Please try again.");
    }
  }

  return (
    <Pressable onPress={handlePress} hitSlop={8}>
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
