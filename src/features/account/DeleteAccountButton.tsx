import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { confirmAction } from "@/lib/dialogs";

import { deleteMyAccount } from "./account-api";
import { signOutHere } from "./sign-out-here";

export function DeleteAccountButton() {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function confirm() {
    confirmAction({
      title: "Delete your account?",
      message:
        "Your name, your status and your group memberships are deleted for good. Groups where you're the only member are deleted too. This can't be undone.",
      confirmLabel: "Delete",
      isDestructive: true,
      onConfirm: handleDelete,
    });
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
