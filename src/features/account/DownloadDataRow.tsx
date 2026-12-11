import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { SettingsRow } from "@/components/ui/SettingsRow";
import { useSession } from "@/features/auth/SessionProvider";
import { usePeoplePhotos } from "@/features/photos/PeoplePhotosProvider";
import { downloadMyPhotoAsDataUri } from "@/features/photos/photos-api";
import { settingsStrings } from "@/features/settings/strings";
import { showMessage } from "@/lib/dialogs";
import { useStrings } from "@/lib/i18n/strings";

import { fetchMyDataExport } from "./account-api";
import { exportFileName, exportFileText, withProfilePhoto } from "./data-export";
import { saveDataExport } from "./save-data-export";

// Settings → Account → "Download your data" (#162): a copy of everything the server keeps about
// you (GDPR articles 15 and 20), without anyone running SQL by hand.
export function DownloadDataRow() {
  const s = useStrings(settingsStrings);
  const { session } = useSession();
  const { myPhotoVersion } = usePeoplePhotos();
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
      // Always asked (not only when the app thinks there is one), so a photo added on another
      // phone a minute ago is in the file too.
      const photoUri = session === null ? null : await downloadMyPhotoAsDataUri(session.user.id);
      const photo = photoUri === null ? null : { updatedAt: myPhotoVersion, dataUri: photoUri };
      const fileName = exportFileName(new Date());
      const outcome = await saveDataExport(fileName, exportFileText(withProfilePhoto(data, photo)));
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
