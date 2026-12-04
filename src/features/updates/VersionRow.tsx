import Constants from "expo-constants";
import * as Updates from "expo-updates";
import { StyleSheet, Text, View } from "react-native";

import { IS_WEB } from "@/lib/platform";

// Which version is running, so a bug report can say exactly what someone had.
export function VersionRow() {
  const appVersion = Constants.expoConfig?.version ?? "?";
  return (
    <View style={styles.row}>
      <Text style={styles.label}>Version</Text>
      <Text style={styles.value}>
        {appVersion} · {describeUpdate()}
      </Text>
    </View>
  );
}

function describeUpdate(): string {
  // The web version is always the newest: the browser loads it fresh from GitHub Pages.
  if (IS_WEB) {
    return "web";
  }
  if (!Updates.isEnabled) {
    return "development";
  }
  if (Updates.isEmbeddedLaunch || Updates.createdAt === null) {
    return "as installed";
  }
  const date = Updates.createdAt.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  // The first characters of the update's id tell two updates from the same day apart.
  return `update ${date} (${(Updates.updateId ?? "").slice(0, 8)})`;
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 16, paddingVertical: 14 },
  label: { fontSize: 16 },
  value: { marginTop: 2, fontSize: 14, color: "#666666", fontVariant: ["tabular-nums"] },
});
