import { useRouter } from "expo-router";
import { useState } from "react";
import { Linking, ScrollView, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {
  requestDetectionPermissions,
  startCampusDetection,
} from "@/features/geofence/campus-detection";
import { PHONE_OS } from "@/lib/platform";
import { useTheme } from "@/theme/ThemeProvider";

const START_ERROR = "Couldn't turn on automatic detection. Please try again.";

// Explains why the permissions are needed before the system dialogs appear (docs/SPEC.md, F5).
export default function LocationPermissionScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [isWorking, setIsWorking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function handleContinue() {
    setIsWorking(true);
    setProblem(null);
    try {
      const newProblem = (await requestDetectionPermissions()) ?? (await startCampusDetection());
      if (newProblem === null) {
        router.back();
        return;
      }
      setProblem(newProblem);
    } catch {
      setProblem(START_ERROR);
    } finally {
      setIsWorking(false);
    }
  }

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <View style={[styles.badge, { backgroundColor: colors.accentSoft }]}>
        <Icon name={{ ios: "location.circle", android: "where_to_vote", web: "where_to_vote" }} size={44} color={colors.primary} />
      </View>
      <AppText variant="title" accessibilityRole="header">
        Notice when you're on campus
      </AppText>
      <AppText style={styles.paragraph}>
        Campus Radar can set you to "At uni" when you arrive at the TUHH campus and "Not at uni" when
        you leave, even when the app is closed.
      </AppText>
      <AppText style={styles.paragraph}>
        {PHONE_OS === "ios"
          ? 'For this, your iPhone needs location access set to "Always", with "Precise Location" on.'
          : 'For this, Android needs location access set to "Allow all the time".'}
      </AppText>
      <Card style={styles.privacy}>
        <AppText variant="bodyStrong">Your position stays on your phone</AppText>
        <AppText variant="caption" style={styles.privacyText}>
          Friends only see "At uni" or "Not at uni". The app only watches for the TUHH campus, and
          you can turn this off at any time.
        </AppText>
      </Card>

      {problem !== null && (
        <AppText variant="caption" tone="danger" style={styles.paragraph}>
          {problem}
        </AppText>
      )}

      <View style={styles.buttons}>
        <Button title="Continue" onPress={handleContinue} loading={isWorking} />
        {problem !== null && (
          <Button title="Open phone settings" variant="secondary" onPress={() => Linking.openSettings()} />
        )}
        <Button title="Not now" variant="plain" onPress={() => router.back()} disabled={isWorking} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 24, gap: 4 },
  badge: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  paragraph: { marginTop: 12, lineHeight: 23 },
  privacy: { marginTop: 20 },
  privacyText: { marginTop: 4 },
  buttons: { gap: 8, marginTop: 24 },
});
