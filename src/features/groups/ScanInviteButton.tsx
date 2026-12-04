import { CameraView, useCameraPermissions, type BarcodeScanningResult } from "expo-camera";
import { useRef, useState } from "react";
import { Linking, Modal, Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { haptic } from "@/lib/haptics";
import { IS_WEB } from "@/lib/platform";
import { useTheme } from "@/theme/ThemeProvider";

import { inviteCodeFromText } from "./invite-link";

// "Scan QR code" next to "Join with a code" (Android app). The camera picture is only read on
// the phone, by the scanner built into expo-camera; nothing is recorded or sent.
// Not on the web: iPhones scan with the Camera app, which opens the invite link directly.
export function ScanInviteButton({ onCode, style }: { onCode: (code: string) => void; style?: ViewStyle }) {
  const [isOpen, setIsOpen] = useState(false);
  if (IS_WEB) {
    return null;
  }
  return (
    <>
      <Button title="Scan QR code" variant="secondary" onPress={() => setIsOpen(true)} style={style} />
      {isOpen && (
        <ScannerModal
          onClose={() => setIsOpen(false)}
          onCode={(code) => {
            setIsOpen(false);
            onCode(code);
          }}
        />
      )}
    </>
  );
}

function ScannerModal({ onClose, onCode }: { onClose: () => void; onCode: (code: string) => void }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [hint, setHint] = useState("Point the camera at the QR code on your friend's phone.");
  // The scanner reports the same code many times a second: act on the first one only.
  const isDone = useRef(false);

  function handleScan(result: BarcodeScanningResult) {
    if (isDone.current) {
      return;
    }
    const code = inviteCodeFromText(result.data);
    if (code === null) {
      setHint("That's not a Uni Radar invite. Ask your friend for Show QR code in their group.");
      return;
    }
    isDone.current = true;
    haptic("success");
    onCode(code);
  }

  return (
    <Modal visible animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.fill, { backgroundColor: colors.background }]}>
        {permission?.granted ? (
          <>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
              onBarcodeScanned={handleScan}
            />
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
              Scan an invite
            </AppText>
            <AppText tone="muted" style={styles.center}>
              Uni Radar needs the camera to read the QR code. The picture stays on your phone.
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
    top: "28%",
    width: 240,
    height: 240,
    borderWidth: 3,
    borderRadius: 24,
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
