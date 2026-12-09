import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { KeyboardScrollView } from "@/components/ui/KeyboardScrollView";
import { PasswordField } from "@/components/ui/PasswordField";
import { TextField } from "@/components/ui/TextField";

import { EmailNotConfirmedError, signIn, signUp } from "@/features/auth/auth-api";
import { handOverEmail } from "@/features/auth/email-handoff";
import {
  MAX_DISPLAY_NAME_LENGTH,
  MIN_PASSWORD_LENGTH,
  validateDisplayName,
  validateEmail,
  validatePassword,
} from "@/features/auth/validation";
import { useOnboarding, type AuthMode } from "@/features/onboarding/OnboardingProvider";
import { useTheme } from "@/theme/ThemeProvider";

export default function SignIn() {
  const { colors } = useTheme();
  const router = useRouter();
  // Opens with the form picked on the last welcome page.
  const { startMode } = useOnboarding();
  const [mode, setMode] = useState<AuthMode>(startMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isSignUp = mode === "sign-up";

  function openCheckInbox(from: "sign-up" | "sign-in") {
    handOverEmail(email, from);
    router.push("/check-inbox");
  }

  function switchMode() {
    setMode(isSignUp ? "sign-in" : "sign-up");
    setError(null);
  }

  async function handleSubmit() {
    // `??` picks the first message that isn't null, i.e. the first problem found.
    const inputError =
      validateEmail(email) ??
      validatePassword(password) ??
      (isSignUp ? validateDisplayName(displayName) : null);
    if (inputError !== null) {
      setError(inputError);
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      if (isSignUp) {
        const result = await signUp(email, password, displayName);
        if (result === "confirm-email") {
          openCheckInbox("sign-up");
          // Coming back from there means signing in (after confirming), not signing up again.
          setMode("sign-in");
        }
      } else {
        await signIn(email, password);
      }
      // Otherwise no navigation needed: the root layout switches screens once the session exists.
    } catch (e) {
      if (e instanceof EmailNotConfirmedError) {
        // Right password, email not confirmed yet: the next screen can send a new link.
        openCheckInbox("sign-in");
        return;
      }
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    // keyboardShouldPersistTaps: the button works on the first tap even while the keyboard is open.
    <KeyboardScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <AppText variant="label" tone="primary" style={styles.center}>
        Campus Radar
      </AppText>
      <AppText variant="hero" style={[styles.center, styles.title]} accessibilityRole="header">
        {isSignUp ? "Create your account" : "Welcome back"}
      </AppText>
      <AppText variant="body" tone="muted" style={[styles.center, styles.subtitle]}>
        See which of your friends are at TUHH right now.
      </AppText>

      <View style={styles.fields}>
        {isSignUp && (
          <TextField
            label="Your name"
            placeholder="Shown to your friends, e.g. Lena"
            value={displayName}
            onChangeText={setDisplayName}
            autoComplete="name"
            maxLength={MAX_DISPLAY_NAME_LENGTH}
          />
        )}
        <TextField
          label="Email"
          placeholder="you@example.com"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
        />
        <PasswordField
          label="Password"
          placeholder={isSignUp ? `At least ${MIN_PASSWORD_LENGTH} characters` : "Your password"}
          value={password}
          onChangeText={setPassword}
          autoCapitalize="none"
          autoComplete={isSignUp ? "new-password" : "current-password"}
          onSubmitEditing={handleSubmit}
        />
        {!isSignUp && (
          <Button
            title="Forgot password?"
            variant="plain"
            onPress={() => {
              handOverEmail(email);
              router.push("/forgot-password");
            }}
            disabled={isSubmitting}
            style={styles.forgot}
          />
        )}
      </View>

      {error !== null && (
        <AppText variant="caption" tone="danger" style={[styles.center, styles.error]}>
          {error}
        </AppText>
      )}

      <Button title={isSignUp ? "Create account" : "Sign in"} onPress={handleSubmit} loading={isSubmitting} />
      <Button
        title={isSignUp ? "Already have an account? Sign in" : "No account yet? Create one"}
        variant="plain"
        onPress={switchMode}
        disabled={isSubmitting}
        style={styles.switchMode}
      />
    </KeyboardScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: "center", padding: 24 },
  center: { textAlign: "center" },
  title: { marginTop: 8 },
  subtitle: { marginTop: 8, marginBottom: 28 },
  fields: { gap: 12, marginBottom: 16 },
  error: { marginBottom: 12 },
  switchMode: { marginTop: 12 },
  forgot: { alignSelf: "flex-end", minHeight: 44 },
});
