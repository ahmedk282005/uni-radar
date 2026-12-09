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
import { ALWAYS_ALLOW, PHONE_OS, PRECISE_LOCATION } from "@/lib/platform";
import { detectionStrings } from "@/features/geofence/strings";
import { commonStrings } from "@/lib/i18n/common-strings";
import { strings, useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";


// Explains why the permissions are needed before the system dialogs appear (docs/SPEC.md, F5).
export default function LocationPermissionScreen() {
  const s = useStrings(detectionStrings);
  const common = useStrings(commonStrings);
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
      setProblem(strings(detectionStrings).startError);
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
        {s.permissionTitle}
      </AppText>
      <AppText style={styles.paragraph}>
        {s.permissionText}
      </AppText>
      <AppText style={styles.paragraph}>
        {PHONE_OS === "ios"
          ? s.permissionIos(ALWAYS_ALLOW, PRECISE_LOCATION)
          : s.permissionAndroid(ALWAYS_ALLOW)}
      </AppText>
      <Card style={styles.privacy}>
        <AppText variant="bodyStrong">{s.positionStays}</AppText>
        <AppText variant="caption" style={styles.privacyText}>
          {s.positionStaysText}
        </AppText>
      </Card>

      {problem !== null && (
        <AppText variant="caption" tone="danger" style={styles.paragraph}>
          {problem}
        </AppText>
      )}

      <View style={styles.buttons}>
        <Button title={common.continue} onPress={handleContinue} loading={isWorking} />
        {problem !== null && (
          <Button title={s.openPhoneSettings} variant="secondary" onPress={() => Linking.openSettings()} />
        )}
        <Button title={s.notNow} variant="plain" onPress={() => router.back()} disabled={isWorking} />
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
