import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { removeTimetable } from "@/features/timetable/timetable-storage";
import { removeCertificate } from "@/features/wallet/certificate-file";
import { removeLibraryCard } from "@/features/wallet/library-card-storage";
import { confirmAction } from "@/lib/dialogs";

import { deleteMyAccount } from "./account-api";
import { signOutHere } from "./sign-out-here";
import { settingsStrings } from "@/features/settings/strings";
import { useStrings } from "@/lib/i18n/strings";

export function DeleteAccountButton() {
  const s = useStrings(settingsStrings);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function confirm() {
    confirmAction({
      title: s.deleteAccountTitle,
      message: s.deleteAccountMessage,
      confirmLabel: s.delete,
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
      setError(e instanceof Error ? e.message : s.couldNotDeleteAccount);
      setIsDeleting(false);
      return;
    }
    // The wallet never reached our server, so it's removed here, on the phone.
    removeLibraryCard();
    removeTimetable();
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
      <Button title={s.deleteAccount} variant="danger" onPress={confirm} loading={isDeleting} style={styles.button} />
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
