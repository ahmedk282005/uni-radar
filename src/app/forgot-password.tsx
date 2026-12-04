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
import { useTheme } from "@/theme/ThemeProvider";

// "Forgot password?" from the sign-in screen: sends an email with a link that opens the app,
// where the reset screen asks for the new password.
export default function ForgotPassword() {
  const { colors } = useTheme();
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
      setError(e instanceof Error ? e.message : "Something went wrong.");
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
        {sentTo === null ? "Forgot your password?" : "Check your email"}
      </AppText>

      {sentTo === null ? (
        <>
          <AppText variant="body" tone="muted" style={styles.text}>
            Enter your email and we'll send you a link to choose a new password.
          </AppText>
          <TextField
            label="Email"
            placeholder="you@example.com"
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
          <Button title="Send link" onPress={handleSend} loading={isSending} style={styles.button} />
        </>
      ) : (
        <>
          {/* Worded so it doesn't reveal whether an account exists for this address. */}
          <AppText variant="body" style={styles.text}>
            If there's an account for {sentTo}, an email with a link is on its way. Open it on this
            phone: the link brings you back here to choose a new password.
          </AppText>
          <AppText variant="caption" style={styles.text}>
            Nothing after a few minutes? Check your spam folder, or try again.
          </AppText>
          <View style={styles.actions}>
            <Button title="Back to sign in" onPress={() => router.back()} />
            <Button title="Send again" variant="plain" onPress={() => setSentTo(null)} />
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
