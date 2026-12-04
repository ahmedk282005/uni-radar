import { useEffect } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";

import { useEmailConfirmation } from "@/features/auth/EmailConfirmationProvider";
import { forgetLinkInAddressBar } from "@/features/auth/PasswordRecoveryProvider";
import { useTheme } from "@/theme/ThemeProvider";

// Where the link from the "confirm your email" email lands. A working link signs the person in
// and the root layout moves on by itself; this screen only shows the wait or a broken link.
export default function ConfirmEmail() {
  const { colors } = useTheme();
  const { isStarting, problem, finish } = useEmailConfirmation();

  // Web: keep the tokens out of the address bar (see reset-password.tsx for why it's repeated).
  useEffect(() => {
    const timers = [0, 250, 750, 2000].map((ms) => setTimeout(forgetLinkInAddressBar, ms));
    return () => timers.forEach(clearTimeout);
  }, []);

  if (isStarting || problem === null) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <AppText tone="muted">Confirming your email…</AppText>
      </View>
    );
  }

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.container}>
      <AppText variant="title" accessibilityRole="header">
        Link not working
      </AppText>
      <AppText variant="body" style={styles.text}>
        {problem}
      </AppText>
      <Button title="Go to sign in" onPress={finish} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 24, gap: 12 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
  text: { marginBottom: 4 },
});
