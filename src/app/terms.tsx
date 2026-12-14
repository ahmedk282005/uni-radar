import { Linking, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { SignOutButton } from "@/features/account/SignOutButton";
import { useSession } from "@/features/auth/SessionProvider";
import { privacyPolicyUrl } from "@/features/settings/privacy-policy";
import { termsStrings } from "@/features/terms/strings";
import { termsUrl } from "@/features/terms/terms";
import { rememberTermsAccepted } from "@/features/terms/terms-store";
import { showMessage } from "@/lib/dialogs";
import { useLanguage, useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

// The terms of use in short (#174). Shown to everybody who is signed in and hasn't accepted the
// current version on this phone: new accounts right after the first sign-in, existing accounts
// once on their next app open. The root layout shows nothing else until "I agree" is tapped;
// "Sign out" is the way out for someone who doesn't agree.
export default function Terms() {
  const { colors } = useTheme();
  const s = useStrings(termsStrings);
  const language = useLanguage();
  const { session } = useSession();
  const userId = session?.user.id ?? null;

  async function open(url: string) {
    try {
      await Linking.openURL(url);
    } catch {
      showMessage(s.couldNotOpenPage, url);
    }
  }

  const rules = [s.ruleAge, s.ruleDecent, s.ruleAttendance, s.ruleHint, s.ruleFree, s.ruleDelete];

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <AppText variant="title" accessibilityRole="header">
          {s.title}
        </AppText>
        <AppText tone="muted">{s.intro}</AppText>
        {rules.map((rule) => (
          <View key={rule} style={styles.rule}>
            <AppText style={styles.bullet}>•</AppText>
            <AppText style={styles.ruleText}>{rule}</AppText>
          </View>
        ))}
        <Button title={s.readFull} variant="plain" onPress={() => void open(termsUrl(language))} />
        <Button title={s.readPrivacy} variant="plain" onPress={() => void open(privacyPolicyUrl(language))} />
      </ScrollView>
      <View style={styles.buttons}>
        <Button
          title={s.accept}
          disabled={userId === null}
          onPress={() => userId !== null && rememberTermsAccepted(userId)}
        />
        <AppText variant="caption" style={styles.footnote}>
          {s.agreeNote}
        </AppText>
        <SignOutButton />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: 28, paddingTop: 24, paddingBottom: 12, gap: 14 },
  rule: { flexDirection: "row", gap: 10 },
  bullet: { width: 12 },
  ruleText: { flex: 1 },
  buttons: { paddingHorizontal: 24, paddingBottom: 24, gap: 10 },
  footnote: { textAlign: "center" },
});
