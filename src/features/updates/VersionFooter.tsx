import Constants from "expo-constants";
import { useRouter } from "expo-router";
import * as Updates from "expo-updates";
import { Pressable, StyleSheet } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { IS_WEB } from "@/lib/platform";
import { settingsStrings } from "@/features/settings/strings";
import { currentLanguage, strings, useStrings } from "@/lib/i18n/strings";

// The footer of Settings: which version is running, so a bug report can say exactly what
// someone had.
//
// The number is the running code's own: `version` in app.json gets a new patch number for every
// update and a new minor number for every new APK/iPhone build (docs/DECISIONS.md, #112). It's
// read from the running code's config, and an update carries the app.json it was published with,
// so after an update this says 1.1.1 although the installed APK (Android's app info) says 1.1.0.
// The date and the update's id stay as a cross-check against EAS for bug reports.
//
// A long press opens the detection log: a diagnostics screen for the maintainer during campus
// tests, deliberately out of testers' way. The web version has no detection, so no log.
export function VersionFooter() {
  const router = useRouter();
  const appVersion = Constants.expoConfig?.version ?? "?";
  const s = useStrings(settingsStrings);
  return (
    <Pressable
      style={styles.footer}
      onLongPress={IS_WEB ? undefined : () => router.push("/detection-log")}
      delayLongPress={800}
      // Read as plain text: the long press is a maintainer shortcut, not a feature.
      accessibilityRole="text"
    >
      <AppText variant="caption" style={styles.value}>
        {s.versionLine(appVersion)}
      </AppText>
      <AppText variant="caption" style={styles.value}>
        {describeUpdate()}
      </AppText>
    </Pressable>
  );
}

function describeUpdate(): string {
  const s = strings(settingsStrings);
  // The web version is always the newest: the browser loads it fresh from GitHub Pages.
  if (IS_WEB) {
    return s.versionWeb;
  }
  if (!Updates.isEnabled) {
    return s.versionDevelopment;
  }
  if (Updates.isEmbeddedLaunch || Updates.createdAt === null) {
    return s.versionAsInstalled;
  }
  const date = Updates.createdAt.toLocaleString(currentLanguage() === "de" ? "de-DE" : "en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  // The first characters of the update's id tell two updates from the same day apart.
  return s.versionUpdate(date, (Updates.updateId ?? "").slice(0, 8));
}

const styles = StyleSheet.create({
  // Small and centred under the last card, like the version line at the bottom of most apps'
  // settings (#297): useful for bug reports, out of the way otherwise.
  footer: { alignItems: "center", paddingTop: 20, paddingBottom: 8, gap: 2 },
  value: { fontVariant: ["tabular-nums"], textAlign: "center" },
});
