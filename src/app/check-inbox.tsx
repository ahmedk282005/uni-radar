import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";

import { resendConfirmationEmail } from "@/features/auth/auth-api";
import { takeHandedOverEmail, takeHandedOverReason } from "@/features/auth/email-handoff";
import { authStrings } from "@/features/auth/strings";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

// Supabase allows one confirmation email per address per minute; waiting here avoids a
// confusing "too many emails" error.
const RESEND_WAIT_SECONDS = 60;

// After creating an account (or signing in before confirming): the account only works once the
// link in the email has been opened. The link opens the app again (confirm-email screen).
export default function CheckInbox() {
  const { colors } = useTheme();
  const s = useStrings(authStrings);
  const common = useStrings(commonStrings);
  const router = useRouter();
  // The address from the sign-in screen (in memory, never in the URL).
  const [email] = useState(takeHandedOverEmail);
  // "sign-in": they tried to sign in before confirming. The last email may be old or lost, so
  // a new one can be sent straight away. Otherwise one was sent a moment ago (sign-up).
  const [cameFromSignIn] = useState(() => takeHandedOverReason() === "sign-in");
  const [secondsLeft, setSecondsLeft] = useState(cameFromSignIn ? 0 : RESEND_WAIT_SECONDS);
  const [isSending, setIsSending] = useState(false);
  const [note, setNote] = useState<{ text: string; isError: boolean } | null>(null);

  useEffect(() => {
    if (secondsLeft <= 0) {
      return;
    }
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  async function handleResend() {
    setIsSending(true);
    setNote(null);
    try {
      await resendConfirmationEmail(email);
      setNote({ text: s.sentNewest, isError: false });
      setSecondsLeft(RESEND_WAIT_SECONDS);
    } catch (e) {
      setNote({ text: e instanceof Error ? e.message : common.somethingWentWrong, isError: true });
    } finally {
      setIsSending(false);
    }
  }

  function backToSignIn() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/sign-in");
    }
  }

  // Opened without an address (e.g. the web page was reloaded): nothing to resend to.
  const canResend = email !== "";

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.container}>
      <AppText variant="title" accessibilityRole="header">
        {s.confirmYourEmail}
      </AppText>
      <AppText variant="body" style={styles.text}>
        {cameFromSignIn && s.notConfirmedYet}
        {canResend ? s.sentLinkTo(email) : s.sentLink}
        {s.openOnThisPhone}
      </AppText>
      <AppText variant="caption" tone="muted" style={styles.text}>
        {s.checkSpam}
      </AppText>

      {note !== null && (
        <AppText variant="caption" tone={note.isError ? "danger" : "muted"}>
          {note.text}
        </AppText>
      )}

      <View style={styles.actions}>
        {canResend && (
          <Button
            title={secondsLeft > 0 ? s.sendAgainIn(secondsLeft) : s.sendAgain}
            variant="secondary"
            onPress={handleResend}
            loading={isSending}
            disabled={secondsLeft > 0}
          />
        )}
        <Button title={common.backToSignIn} variant="plain" onPress={backToSignIn} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 24, gap: 12 },
  text: { marginBottom: 4 },
  actions: { gap: 8, marginTop: 8 },
});
