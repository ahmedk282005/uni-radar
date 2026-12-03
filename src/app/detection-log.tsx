import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";

import { formatEntry, type LogEntry } from "@/features/geofence/detection-log";
import { getLog } from "@/features/geofence/detection-storage";

// What automatic detection did recently, newest first. Kept on this phone only, without any
// positions, for checking campus tests. Cleared on sign-out and when detection is turned off.
export default function DetectionLogScreen() {
  const [entries, setEntries] = useState<LogEntry[]>([]);

  useFocusEffect(
    useCallback(() => {
      setEntries(getLog());
    }, []),
  );

  const now = new Date();
  return (
    <FlatList
      style={styles.list}
      data={entries}
      keyExtractor={(entry, index) => `${entry.at}-${index}`}
      renderItem={({ item }) => <Text style={styles.entry}>{formatEntry(item, now)}</Text>}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      ListHeaderComponent={
        <Text style={styles.intro}>
          Stays on this phone, never includes your position. Pull down the list on the main screen
          to refresh it.
        </Text>
      }
      ListEmptyComponent={<Text style={styles.empty}>Nothing yet.</Text>}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  intro: {
    padding: 16,
    fontSize: 13,
    color: "#666666",
  },
  entry: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    fontVariant: ["tabular-nums"],
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#dddddd",
  },
  empty: {
    padding: 24,
    textAlign: "center",
    color: "#666666",
  },
});
