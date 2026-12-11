import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { StatusScreen } from "@/components/ui/StatusScreen";

import { useEmailConfirmation } from "@/features/auth/EmailConfirmationProvider";
import { forgetLinkInAddressBar } from "@/features/auth/PasswordRecoveryProvider";
import { authStrings } from "@/features/auth/strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

// Where the link from the "confirm your email" email lands. A working link signs the person in
// and this screen says so; its button moves on to group setup or the radar. Otherwise it shows
// the wait or a broken link.
export default function ConfirmEmail() {
  const { colors } = useTheme();
  const s = useStrings(authStrings);
  const { isStarting, isConfirmed, isConfirmedElsewhere, problem, finish } = useEmailConfirmation();

  // Web: keep the tokens out of the address bar (see reset-password.tsx for why it's repeated).
  useEffect(() => {
    const timers = [0, 250, 750, 2000].map((ms) => setTimeout(forgetLinkInAddressBar, ms));
    return () => timers.forEach(clearTimeout);
  }, []);

  if (isConfirmed) {
    return (
      <StatusScreen
        tone="done"
        title={s.emailConfirmed}
        text={s.emailConfirmedText}
        button={{ label: s.letsGo, onPress: finish }}
      />
    );
  }

  // The email is confirmed, but this phone didn't ask for the link, so it can't sign in here.
  if (isConfirmedElsewhere) {
    return (
      <StatusScreen
        tone="done"
        title={s.emailConfirmed}
        text={s.confirmedOnOtherPhone}
        button={{ label: s.goToSignIn, onPress: finish }}
      />
    );
  }

  if (isStarting || problem === null) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <AppText tone="muted">{s.confirmingEmail}</AppText>
      </View>
    );
  }

  return (
    <StatusScreen
      tone="problem"
      title={s.linkNotWorking}
      text={problem}
      button={{ label: s.goToSignIn, onPress: finish }}
    />
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
});
