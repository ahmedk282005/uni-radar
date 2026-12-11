import { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { haptic } from "@/lib/haptics";
import { useStrings } from "@/lib/i18n/strings";
import { IS_WEB } from "@/lib/platform";

import { usePeoplePhotos } from "./PeoplePhotosProvider";
import { removeMyPhoto, uploadMyPhoto } from "./photos-api";
import { CameraPermissionError, pickPhoto, preparePhoto, type PhotoSource } from "./prepare-photo";
import { photoStrings } from "./strings";

type PhotoSheetProps = {
  userId: string;
  // For the initials circle shown while there's no photo.
  name: string;
  onClose: () => void;
};

type Busy = PhotoSource | "remove" | null;

// Add, change or remove your profile photo (#321). Opened from Settings → Profile → Photo and
// from the one-time suggestion on the radar. Says who sees it right at the top, because that's
// the first thing people wonder about a photo.
export function PhotoSheet({ userId, name, onClose }: PhotoSheetProps) {
  const s = useStrings(photoStrings);
  const { myPhotoVersion, refresh } = usePeoplePhotos();
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const hasPhoto = myPhotoVersion !== null;

  async function addFrom(source: PhotoSource) {
    setError(null);
    setIsCameraOff(false);
    let uri: string | null;
    try {
      uri = await pickPhoto(source);
    } catch (e) {
      if (e instanceof CameraPermissionError) {
        setIsCameraOff(true);
      } else {
        setError(s.readError);
      }
      return;
    }
    if (uri === null) {
      // Cancelled in the picker: nothing to say.
      return;
    }
    setBusy(source);
    let jpeg: Uint8Array;
    try {
      jpeg = await preparePhoto(uri);
    } catch {
      setError(s.readError);
      setBusy(null);
      return;
    }
    try {
      await uploadMyPhoto(userId, jpeg);
      haptic("success");
      refresh();
      onClose();
    } catch {
      setError(s.saveError);
      setBusy(null);
    }
  }

  async function remove() {
    setError(null);
    setBusy("remove");
    try {
      await removeMyPhoto(userId);
      refresh();
      onClose();
    } catch {
      setError(s.removeError);
      setBusy(null);
    }
  }

  return (
    <Sheet isOpen onClose={onClose} title={s.sheetTitle} subtitle={s.sheetSubtitle}>
      <View style={styles.preview}>
        <Avatar userId={userId} name={name} size={96} />
      </View>
      <Button
        title={s.chooseFromPhotos}
        onPress={() => addFrom("library")}
        loading={busy === "library"}
        disabled={busy !== null && busy !== "library"}
      />
      {/* The web version is only for checks on a computer: no camera there. */}
      {!IS_WEB && (
        <Button
          title={s.takePhoto}
          variant="secondary"
          onPress={() => addFrom("camera")}
          loading={busy === "camera"}
          disabled={busy !== null && busy !== "camera"}
        />
      )}
      {isCameraOff && (
        <>
          <AppText variant="caption" tone="danger">
            {s.cameraOff}
          </AppText>
          <Button title={s.openPhoneSettings} variant="secondary" onPress={() => Linking.openSettings()} />
        </>
      )}
      {error !== null && (
        <AppText variant="caption" tone="danger">
          {error}
        </AppText>
      )}
      {hasPhoto && (
        <Button
          title={s.removePhoto}
          variant="danger"
          onPress={remove}
          loading={busy === "remove"}
          disabled={busy !== null && busy !== "remove"}
        />
      )}
      <AppText variant="caption" tone="muted" style={styles.note}>
        {s.howItIsSaved}
      </AppText>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  preview: { alignItems: "center", paddingVertical: 8 },
  note: { textAlign: "center" },
});
