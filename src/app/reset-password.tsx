import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { KeyboardScrollView } from "@/components/ui/KeyboardScrollView";
import { PasswordField } from "@/components/ui/PasswordField";

import { setNewPassword } from "@/features/auth/auth-api";
import { forgetLinkInAddressBar, usePasswordRecovery } from "@/features/auth/PasswordRecoveryProvider";
import { MIN_PASSWORD_LENGTH, validatePassword } from "@/features/auth/validation";
import { showMessage } from "@/lib/dialogs";
import { useTheme } from "@/theme/ThemeProvider";

// Where the link from the reset email lands. The root layout allows only this screen until the
// new password is saved or the person cancels (PasswordRecoveryProvider).
export default function ResetPassword() {
  const { colors } = useTheme();
  const { isStarting, problem, finish, cancel } = usePasswordRecovery();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Web: the router writes the URL it was opened with (tokens included) back while it settles
  // on this screen, at a moment that isn't exposed. So clear it a few times during the first
  // two seconds; on a phone this does nothing.
  useEffect(() => {
    const timers = [0, 250, 750, 2000].map((ms) => setTimeout(forgetLinkInAddressBar, ms));
    return () => timers.forEach(clearTimeout);
  }, []);

  async function handleSave() {
    const inputError = validatePassword(password);
    if (inputError !== null) {
      setError(inputError);
      return;
    }
    setError(null);
    setIsSaving(true);
    try {
      await setNewPassword(password);
      showMessage("Password changed", "You're signed in with your new password.");
      // The root layout now shows the radar (or group setup).
      finish();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setIsSaving(false);
    }
  }

  async function handleCancel() {
    try {
      await cancel();
    } catch {
      // Signed out on this phone anyway (local sign-out); nothing else to do.
    }
  }

  if (isStarting) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <AppText tone="muted">Checking your link…</AppText>
      </View>
    );
  }

  return (
    <KeyboardScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <AppText variant="title" accessibilityRole="header">
        {problem === null ? "Choose a new password" : "Link not working"}
      </AppText>

      {problem !== null ? (
        <>
          <AppText variant="body" style={styles.text}>
            {problem}
          </AppText>
          <Button title="Back to sign in" onPress={handleCancel} />
        </>
      ) : (
        <>
          <PasswordField
            label="New password"
            placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
            value={password}
            onChangeText={setPassword}
            autoCapitalize="none"
            autoComplete="new-password"
            onSubmitEditing={handleSave}
          />
          {error !== null && (
            <AppText variant="caption" tone="danger">
              {error}
            </AppText>
          )}
          <Button title="Save new password" onPress={handleSave} loading={isSaving} style={styles.button} />
          <Button title="Cancel" variant="plain" onPress={handleCancel} disabled={isSaving} />
        </>
      )}
    </KeyboardScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 24, gap: 12 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
  text: { marginBottom: 4 },
  button: { marginTop: 8 },
});
