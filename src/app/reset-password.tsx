import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { KeyboardScrollView } from "@/components/ui/KeyboardScrollView";
import { PasswordField } from "@/components/ui/PasswordField";
import { StatusScreen } from "@/components/ui/StatusScreen";

import { setNewPassword } from "@/features/auth/auth-api";
import { forgetLinkInAddressBar, usePasswordRecovery } from "@/features/auth/PasswordRecoveryProvider";
import { MIN_PASSWORD_LENGTH, validatePassword } from "@/features/auth/validation";
import { authStrings } from "@/features/auth/strings";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

// Where the link from the reset email lands. The root layout allows only this screen until the
// new password is saved or the person cancels (PasswordRecoveryProvider).
export default function ResetPassword() {
  const { colors } = useTheme();
  const s = useStrings(authStrings);
  const common = useStrings(commonStrings);
  const { isStarting, problem, finish, cancel } = usePasswordRecovery();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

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
      // Say so on a screen in the app's style (a system pop-up didn't match it); its button
      // calls finish(), and the root layout then shows the radar (or group setup).
      setIsSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : common.somethingWentWrong);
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
        <AppText tone="muted">{s.checkingLink}</AppText>
      </View>
    );
  }

  if (isSaved) {
    return (
      <StatusScreen
        tone="done"
        title={s.passwordChanged}
        text={s.passwordChangedText}
        button={{ label: common.continue, onPress: finish }}
      />
    );
  }

  if (problem !== null) {
    return (
      <StatusScreen
        tone="problem"
        title={s.linkNotWorking}
        text={problem}
        button={{ label: common.backToSignIn, onPress: handleCancel }}
      />
    );
  }

  return (
    <KeyboardScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <AppText variant="title" accessibilityRole="header">
        {s.chooseNewPassword}
      </AppText>

      <PasswordField
        label={s.newPassword}
        placeholder={s.passwordPlaceholderNew(MIN_PASSWORD_LENGTH)}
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
      <Button title={s.saveNewPassword} onPress={handleSave} loading={isSaving} style={styles.button} />
      <Button title={common.cancel} variant="plain" onPress={handleCancel} disabled={isSaving} />
    </KeyboardScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 24, gap: 12 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
  button: { marginTop: 8 },
});
