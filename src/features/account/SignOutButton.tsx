import { StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { SettingsRow } from "@/components/ui/SettingsRow";
import { showMessage } from "@/lib/dialogs";

import { signOutHere } from "./sign-out-here";
import { settingsStrings } from "@/features/settings/strings";
import { strings, useStrings } from "@/lib/i18n/strings";

async function signOut(): Promise<void> {
  try {
    await signOutHere();
  } catch (e) {
    const s = strings(settingsStrings);
    showMessage(s.couldNotSignOut, e instanceof Error ? e.message : s.pleaseTryAgain);
  }
}

// Settings → Account: the same, as a row of the list.
export function SignOutRow() {
  const s = useStrings(settingsStrings);
  return <SettingsRow title={s.signOut} tone="primary" accessory="none" onPress={signOut} />;
}

// For screens outside Settings (group setup, the "couldn't load" screen).
export function SignOutButton() {
  const s = useStrings(settingsStrings);
  return (
    <View style={styles.row}>
      <Button title={s.signOut} variant="plain" onPress={signOut} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 4, alignItems: "flex-start" },
  button: { paddingHorizontal: 12 },
});
