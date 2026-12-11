import { useRouter } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { guideStrings } from "@/features/onboarding/guide-strings";
import { howItWorks } from "@/features/onboarding/how-it-works";
import { useOnboarding } from "@/features/onboarding/OnboardingProvider";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

// Settings → Help & info → How Campus Radar works: the tips and the intro to read again (#16).
export default function HowItWorks() {
  const router = useRouter();
  const { colors } = useTheme();
  const { resetTips } = useOnboarding();
  const s = useStrings(guideStrings);

  function showTipsAgain() {
    resetTips();
    router.navigate("/");
  }

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      {howItWorks().map((section) => (
        <Card key={section.title}>
          <AppText variant="heading" accessibilityRole="header">
            {section.title}
          </AppText>
          <AppText variant="body" tone="muted" style={styles.text}>
            {section.text}
          </AppText>
        </Card>
      ))}
      <View style={styles.button}>
        <Button title={s.showTipsAgain} variant="secondary" onPress={showTipsAgain} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 40, gap: 12 },
  text: { marginTop: 6 },
  button: { marginTop: 8 },
});
