import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { KeyboardScrollView } from "@/components/ui/KeyboardScrollView";
import { TextField } from "@/components/ui/TextField";

import { requestPasswordReset } from "@/features/auth/auth-api";
import { takeHandedOverEmail } from "@/features/auth/email-handoff";
import { validateEmail } from "@/features/auth/validation";
import { authStrings } from "@/features/auth/strings";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

// "Forgot password?" from the sign-in screen: sends an email with a link that opens the app,
// where the reset screen asks for the new password.
export default function ForgotPassword() {
  const { colors } = useTheme();
  const s = useStrings(authStrings);
  const common = useStrings(commonStrings);
  const router = useRouter();
  // The address typed on the sign-in screen, so nobody has to type it twice.
  const [email, setEmail] = useState(takeHandedOverEmail);
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function handleSend() {
    const problem = validateEmail(email);
    if (problem !== null) {
      setError(problem);
      return;
    }
    setError(null);
    setIsSending(true);
    try {
      await requestPasswordReset(email);
      setSentTo(email.trim());
    } catch (e) {
      setError(e instanceof Error ? e.message : common.somethingWentWrong);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <KeyboardScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <AppText variant="title" accessibilityRole="header">
        {sentTo === null ? s.forgotYourPassword : s.checkYourEmail}
      </AppText>

      {sentTo === null ? (
        <>
          <AppText variant="body" tone="muted" style={styles.text}>
            {s.forgotIntro}
          </AppText>
          <TextField
            label={common.email}
            placeholder={common.emailPlaceholder}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            onSubmitEditing={handleSend}
          />
          {error !== null && (
            <AppText variant="caption" tone="danger" style={styles.error}>
              {error}
            </AppText>
          )}
          <Button title={s.sendLink} onPress={handleSend} loading={isSending} style={styles.button} />
        </>
      ) : (
        <>
          {/* Worded so it doesn't reveal whether an account exists for this address. */}
          <AppText variant="body" style={styles.text}>
            {s.resetSent(sentTo)}
          </AppText>
          <AppText variant="caption" style={styles.text}>
            {s.resetCheckSpam}
          </AppText>
          <View style={styles.actions}>
            <Button title={common.backToSignIn} onPress={() => router.back()} />
            <Button title={s.sendAgain} variant="plain" onPress={() => setSentTo(null)} />
          </View>
        </>
      )}
    </KeyboardScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 24, gap: 12 },
  text: { marginBottom: 4 },
  error: { marginTop: 4 },
  button: { marginTop: 8 },
  actions: { gap: 8, marginTop: 8 },
});
