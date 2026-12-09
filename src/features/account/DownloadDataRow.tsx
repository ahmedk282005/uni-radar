import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { TitleWithInfo } from "@/components/ui/InfoButton";
import { settingsStrings } from "@/features/settings/strings";
import { showMessage } from "@/lib/dialogs";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { fetchMyDataExport } from "./account-api";
import { exportFileName, exportFileText } from "./data-export";
import { saveDataExport } from "./save-data-export";

// Settings → Account → "Download my data" (#162): a copy of everything the server keeps about
// you (GDPR articles 15 and 20), without anyone running SQL by hand.
export function DownloadDataRow() {
  const { colors } = useTheme();
  const s = useStrings(settingsStrings);
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function download() {
    if (isWorking) {
      return;
    }
    setIsWorking(true);
    setError(null);
    try {
      const data = await fetchMyDataExport();
      const fileName = exportFileName(new Date());
      const outcome = await saveDataExport(fileName, exportFileText(data));
      // The share sheet shows its own result; only a save to a folder needs a word from us.
      if (outcome === "saved") {
        showMessage(s.downloadDataSavedTitle, s.downloadDataSaved(fileName));
      }
    } catch (e) {
      setError(e instanceof Error && e.message === s.downloadDataError ? e.message : s.couldNotDownloadData);
    } finally {
      setIsWorking(false);
    }
  }

  return (
    <View>
      <Pressable
        onPress={download}
        disabled={isWorking}
        style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceMuted }]}
        accessibilityRole="button"
        accessibilityState={{ busy: isWorking }}
      >
        <View style={styles.text}>
          <TitleWithInfo
            title={s.downloadData}
            tuck
            info={{ title: s.downloadData, text: [s.downloadDataInfo1, s.downloadDataInfo2] }}
          />
          <AppText variant="caption">{s.downloadDataText}</AppText>
        </View>
        {isWorking ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <Icon name={{ ios: "square.and.arrow.down", android: "download" }} size={18} color={colors.textMuted} />
        )}
      </Pressable>
      {error !== null && (
        <AppText variant="caption" tone="danger" style={styles.error}>
          {error}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", padding: 16, gap: 8 },
  text: { flex: 1, gap: 2 },
  error: { marginHorizontal: 16, marginBottom: 12 },
});
