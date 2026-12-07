import Constants from "expo-constants";
import { useRouter } from "expo-router";
import * as Updates from "expo-updates";
import { Pressable, StyleSheet } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { IS_WEB } from "@/lib/platform";

// Which version is running, so a bug report can say exactly what someone had.
//
// The number is the APK's: `version` in app.json, raised with every new APK (docs/DECISIONS.md,
// #94). Updates in between keep it and are told apart by their date. It's read from the running
// code's config, so an update shows the number it was published with.
//
// A long press opens the detection log: a diagnostics screen for the maintainer during campus
// tests, deliberately out of testers' way. The web version has no detection, so no log.
export function VersionRow() {
  const router = useRouter();
  const appVersion = Constants.expoConfig?.version ?? "?";
  return (
    <Pressable
      style={styles.row}
      onLongPress={IS_WEB ? undefined : () => router.push("/detection-log")}
      delayLongPress={800}
      // Read as plain text: the long press is a maintainer shortcut, not a feature.
      accessibilityRole="text"
    >
      <AppText variant="bodyStrong">Version</AppText>
      <AppText variant="caption" style={styles.value}>
        {appVersion} · {describeUpdate()}
      </AppText>
    </Pressable>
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
  row: { padding: 16, gap: 2 },
  value: { fontVariant: ["tabular-nums"] },
});
