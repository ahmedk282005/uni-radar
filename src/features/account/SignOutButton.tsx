import { StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { showMessage } from "@/lib/dialogs";

import { signOutHere } from "./sign-out-here";
import { settingsStrings } from "@/features/settings/strings";
import { useStrings } from "@/lib/i18n/strings";

export function SignOutButton() {
  const s = useStrings(settingsStrings);
  async function handlePress() {
    try {
      await signOutHere();
    } catch (e) {
      showMessage(s.couldNotSignOut, e instanceof Error ? e.message : s.pleaseTryAgain);
    }
  }

  return (
    <View style={styles.row}>
      <Button title={s.signOut} variant="plain" onPress={handlePress} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 4, alignItems: "flex-start" },
  button: { paddingHorizontal: 12 },
});
