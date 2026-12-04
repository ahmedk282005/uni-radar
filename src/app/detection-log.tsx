import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Divider } from "@/components/ui/Card";
import { checkBuildingHere } from "@/features/building/update-building";
import { formatEntry, type LogEntry } from "@/features/geofence/detection-log";
import { getLog } from "@/features/geofence/detection-storage";
import { useTheme } from "@/theme/ThemeProvider";

// What automatic detection did recently, newest first. Kept on this phone only, without any
// positions, for checking campus tests. Cleared on sign-out and when detection is turned off.
export default function DetectionLogScreen() {
  const { colors } = useTheme();
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [isChecking, setIsChecking] = useState(false);

  // For the campus test walk: which building the phone thinks it's in right now. Nothing is sent.
  async function handleCheckBuilding() {
    setIsChecking(true);
    await checkBuildingHere();
    setEntries(getLog());
    setIsChecking(false);
  }

  useFocusEffect(
    useCallback(() => {
      setEntries(getLog());
    }, []),
  );

  const now = new Date();
  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      data={entries}
      keyExtractor={(entry, index) => `${entry.at}-${index}`}
      renderItem={({ item }) => (
        <AppText variant="caption" tone="default" style={styles.entry}>
          {formatEntry(item, now)}
        </AppText>
      )}
      ItemSeparatorComponent={() => <Divider />}
      ListHeaderComponent={
        <View style={styles.intro}>
          <AppText variant="caption">
            Stays on this phone, never includes your position. Open it again to see newer entries.
          </AppText>
          <Button
            title="Which building am I in?"
            variant="secondary"
            onPress={handleCheckBuilding}
            loading={isChecking}
          />
        </View>
      }
      ListEmptyComponent={
        <AppText tone="muted" style={styles.empty}>
          Nothing yet.
        </AppText>
      }
    />
  );
}

const styles = StyleSheet.create({
  intro: { padding: 16, gap: 12 },
  entry: { paddingHorizontal: 16, paddingVertical: 10, fontVariant: ["tabular-nums"] },
  empty: { padding: 24, textAlign: "center" },
});
