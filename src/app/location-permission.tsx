import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Button, Linking, ScrollView, StyleSheet, Text, View } from "react-native";

import {
  requestDetectionPermissions,
  startCampusDetection,
} from "@/features/geofence/campus-detection";

const START_ERROR = "Couldn't turn on automatic detection. Please try again.";

// Explains why the permissions are needed before the system dialogs appear (docs/SPEC.md, F5).
export default function LocationPermissionScreen() {
  const router = useRouter();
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
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Notice when you're on campus</Text>
      <Text style={styles.paragraph}>
        Uni Radar can set you to "At uni" when you arrive at the TUHH campus and "Not at uni" when
        you leave, even when the app is closed.
      </Text>
      <Text style={styles.paragraph}>
        For this, Android needs location access set to "Allow all the time".
      </Text>
      <Text style={styles.paragraph}>
        Uni Radar never sends your position anywhere. Friends only see "At uni" or "Not at uni". It
        only watches for the TUHH campus, and you can turn this off at any time.
      </Text>

      {problem !== null && <Text style={styles.problem}>{problem}</Text>}

      {isWorking ? (
        <ActivityIndicator style={styles.spinner} />
      ) : (
        <View style={styles.buttons}>
          <Button title="Continue" onPress={handleContinue} />
          {problem !== null && (
            <Button title="Open settings" onPress={() => Linking.openSettings()} />
          )}
          <Button title="Not now" color="#666666" onPress={() => router.back()} />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  content: {
    padding: 24,
  },
  title: {
    marginBottom: 16,
    fontSize: 22,
    fontWeight: "600",
  },
  paragraph: {
    marginBottom: 12,
    fontSize: 16,
    lineHeight: 23,
  },
  problem: {
    marginBottom: 12,
    color: "#b3261e",
  },
  spinner: {
    marginTop: 12,
  },
  buttons: {
    gap: 12,
    marginTop: 12,
  },
});
