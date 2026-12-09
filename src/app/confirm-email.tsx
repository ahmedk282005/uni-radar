import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { StatusScreen } from "@/components/ui/StatusScreen";

import { useEmailConfirmation } from "@/features/auth/EmailConfirmationProvider";
import { forgetLinkInAddressBar } from "@/features/auth/PasswordRecoveryProvider";
import { useTheme } from "@/theme/ThemeProvider";

// Where the link from the "confirm your email" email lands. A working link signs the person in
// and this screen says so; its button moves on to group setup or the radar. Otherwise it shows
// the wait or a broken link.
export default function ConfirmEmail() {
  const { colors } = useTheme();
  const { isStarting, isConfirmed, problem, finish } = useEmailConfirmation();

  // Web: keep the tokens out of the address bar (see reset-password.tsx for why it's repeated).
  useEffect(() => {
    const timers = [0, 250, 750, 2000].map((ms) => setTimeout(forgetLinkInAddressBar, ms));
    return () => timers.forEach(clearTimeout);
  }, []);

  if (isConfirmed) {
    return (
      <StatusScreen
        tone="done"
        title="Email confirmed"
        text="Welcome to Campus Radar! You're signed in."
        button={{ label: "Let's go", onPress: finish }}
      />
    );
  }

  if (isStarting || problem === null) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <AppText tone="muted">Confirming your email…</AppText>
      </View>
    );
  }

  return (
    <StatusScreen
      tone="problem"
      title="Link not working"
      text={problem}
      button={{ label: "Go to sign in", onPress: finish }}
    />
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
});
