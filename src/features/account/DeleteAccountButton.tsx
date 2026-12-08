import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { removeCertificate } from "@/features/wallet/certificate-file";
import { removeLibraryCard } from "@/features/wallet/library-card-storage";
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
        "Your name, your status and your group memberships are deleted for good. Groups where you're the only member are deleted too, and so is the wallet on this phone. This can't be undone.",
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
    // The wallet never reached our server, so it's removed here, on the phone.
    removeLibraryCard();
    await removeCertificate().catch(() => {});
    try {
      await signOutHere();
    } catch {
      // The login no longer exists on the server; supabase-js still removes it from the phone.
    }
    // The root layout switches to the sign-in screen by itself.
  }

  return (
    <View style={styles.row}>
      <Button title="Delete account" variant="danger" onPress={confirm} loading={isDeleting} style={styles.button} />
      {error !== null && (
        <AppText variant="caption" tone="danger" style={styles.error}>
          {error}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 4, paddingBottom: 4, alignItems: "flex-start" },
  button: { paddingHorizontal: 12 },
  error: { marginHorizontal: 12, marginBottom: 12 },
});
