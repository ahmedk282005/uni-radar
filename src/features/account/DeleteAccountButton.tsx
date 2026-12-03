import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { deleteMyAccount } from "./account-api";
import { signOutHere } from "./sign-out-here";

export function DeleteAccountButton() {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function confirm() {
    Alert.alert(
      "Delete your account?",
      "Your name, your status and your group memberships are deleted for good. Groups where you're the only member are deleted too. This can't be undone.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: handleDelete },
      ],
    );
  }

  async function handleDelete() {
    setIsDeleting(true);
    setError(null);
    try {
      await deleteMyAccount();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't delete your account.");
      setIsDeleting(false);
      return;
    }
    try {
      await signOutHere();
    } catch {
      // The login no longer exists on the server; supabase-js still removes it from the phone.
    }
    // The root layout switches to the sign-in screen by itself.
  }

  return (
    <View style={styles.row}>
      {isDeleting ? (
        <ActivityIndicator />
      ) : (
        <Pressable onPress={confirm} hitSlop={8} accessibilityRole="button">
          <Text style={styles.label}>Delete account</Text>
        </Pressable>
      )}
      {error !== null && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 16, paddingVertical: 14 },
  label: { fontSize: 17, color: "#b3261e" },
  error: { marginTop: 8, color: "#b3261e" },
});
