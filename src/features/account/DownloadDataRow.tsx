import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { SettingsRow } from "@/components/ui/SettingsRow";
import { settingsStrings } from "@/features/settings/strings";
import { showMessage } from "@/lib/dialogs";
import { useStrings } from "@/lib/i18n/strings";

import { fetchMyDataExport } from "./account-api";
import { exportFileName, exportFileText } from "./data-export";
import { saveDataExport } from "./save-data-export";

// Settings → Account → "Download your data" (#162): a copy of everything the server keeps about
// you (GDPR articles 15 and 20), without anyone running SQL by hand.
export function DownloadDataRow() {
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
      <SettingsRow title={s.downloadData} accessory="download" isBusy={isWorking} onPress={download} />
      {error !== null && (
        <AppText variant="caption" tone="danger" style={styles.error}>
          {error}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  error: { marginHorizontal: 16, marginBottom: 12 },
});
