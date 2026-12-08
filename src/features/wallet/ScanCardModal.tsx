import { CameraView, useCameraPermissions, type BarcodeScanningResult, type BarcodeType } from "expo-camera";
import { useRef, useState } from "react";
import { Linking, Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import type { BarcodeFormat } from "@/components/ui/barcode-pattern";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/ThemeProvider";

import { cardFromScan } from "./library-card";

// Every kind of line barcode, also the ones we can't redraw (Code 93, UPC-E): reading them lets
// us say so, instead of the camera silently ignoring the card. No QR codes.
const LINE_BARCODES: BarcodeType[] = ["code128", "code39", "codabar", "itf14", "ean13", "ean8", "upc_a", "code93", "upc_e"];

type ScanCardModalProps = {
  onClose: () => void;
  onCard: (card: { number: string; format: BarcodeFormat }) => void;
};

// Reads the barcode on the plastic library card with the camera (Android and the iPhone app).
// The picture is only read on the phone by expo-camera's scanner; nothing is recorded or sent.
export function ScanCardModal({ onClose, onCard }: ScanCardModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [hint, setHint] = useState("Point the camera at the barcode on your library card.");
  // The scanner reports the same code many times a second: act on the first good one only.
  const isDone = useRef(false);

  function handleScan(result: BarcodeScanningResult) {
    if (isDone.current) {
      return;
    }
    const card = cardFromScan(result.type, result.data);
    if (!card.ok) {
      setHint(card.message);
      return;
    }
    isDone.current = true;
    haptic("success");
    onCard({ number: card.number, format: card.format });
  }

  return (
    <Modal visible animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.fill, { backgroundColor: colors.background }]}>
        {permission?.granted ? (
          <>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: LINE_BARCODES }}
              onBarcodeScanned={handleScan}
            />
            {/* Wide and low, the shape of a barcode, so people hold the card the right way. */}
            <View style={[styles.frame, { borderColor: colors.onCamera }]} pointerEvents="none" />
            <View style={[styles.hint, { backgroundColor: colors.cameraShade, bottom: insets.bottom + 32 }]}>
              <AppText variant="bodyStrong" style={[styles.center, { color: colors.onCamera }]}>
                {hint}
              </AppText>
            </View>
          </>
        ) : (
          <View style={styles.permission}>
            <AppText variant="title" style={styles.center}>
              Scan your library card
            </AppText>
            <AppText tone="muted" style={styles.center}>
              Uni Radar needs the camera to read the barcode. The picture stays on your phone.
            </AppText>
            {permission === null || permission.canAskAgain ? (
              <Button title="Allow camera" onPress={requestPermission} />
            ) : (
              <Button title="Open phone settings" variant="secondary" onPress={() => Linking.openSettings()} />
            )}
          </View>
        )}
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close scanner"
          hitSlop={8}
          style={[styles.close, { top: insets.top + 12, backgroundColor: colors.cameraShade }]}
        >
          <Icon name={{ ios: "xmark", android: "close" }} size={24} color={colors.onCamera} />
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { textAlign: "center" },
  frame: {
    position: "absolute",
    alignSelf: "center",
    top: "32%",
    width: "80%",
    height: 140,
    borderWidth: 3,
    borderRadius: 20,
  },
  hint: { position: "absolute", left: 24, right: 24, padding: 14, borderRadius: 14 },
  permission: { flex: 1, justifyContent: "center", padding: 24, gap: 16 },
  close: {
    position: "absolute",
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
});
