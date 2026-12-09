import { CameraView, useCameraPermissions, type BarcodeScanningResult } from "expo-camera";
import { useRef, useState } from "react";
import { Linking, Modal, Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { readScannedCode } from "@/features/friends/friend-link";
import { haptic } from "@/lib/haptics";
import { useStrings } from "@/lib/i18n/strings";
import { IS_WEB } from "@/lib/platform";
import { useTheme } from "@/theme/ThemeProvider";

import { groupStrings } from "./strings";

// What the scanner is looking for: a group's invite QR, or a friend's QR (#97). Both are links
// to the invite page (`?join=` / `?friend=`), so it can tell them apart and points to the right
// place instead of joining a group with a friend's code or the other way round.
type ScanTarget = "group" | "friend";

type ScanInviteButtonProps = {
  onCode: (code: string) => void;
  target?: ScanTarget;
  style?: ViewStyle;
};

// "Scan QR code" next to "Join with a code" and in "Add a friend" (Android app). The camera
// picture is only read on the phone, by the scanner built into expo-camera; nothing is recorded
// or sent. Not on the web: iPhones scan with the Camera app, which opens the link directly.
export function ScanInviteButton({ onCode, target = "group", style }: ScanInviteButtonProps) {
  const s = useStrings(groupStrings);
  const [isOpen, setIsOpen] = useState(false);
  if (IS_WEB) {
    return null;
  }
  return (
    <>
      <Button title={s.scanQrCode} variant="secondary" onPress={() => setIsOpen(true)} style={style} />
      {isOpen && (
        <ScannerModal
          target={target}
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

type ScannerModalProps = { target: ScanTarget; onClose: () => void; onCode: (code: string) => void };

function ScannerModal({ target, onClose, onCode }: ScannerModalProps) {
  const s = useStrings(groupStrings);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [hint, setHint] = useState(s.pointCamera);
  // The scanner reports the same code many times a second: act on the first one only.
  const isDone = useRef(false);

  function handleScan(result: BarcodeScanningResult) {
    if (isDone.current) {
      return;
    }
    const scanned = readScannedCode(result.data);
    if (scanned === null) {
      setHint(target === "group" ? s.notAnInvite : s.notAFriendCode);
      return;
    }
    // A bare code (a QR made by hand) could be either: it's taken as what you're looking for.
    if (scanned.kind === "friend" && target === "group") {
      setHint(s.friendCodeHere);
      return;
    }
    if (scanned.kind === "group" && target === "friend") {
      setHint(s.groupInviteHere);
      return;
    }
    isDone.current = true;
    haptic("success");
    onCode(scanned.code);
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
              {target === "group" ? s.scanAnInvite : s.scanAFriendCode}
            </AppText>
            <AppText tone="muted" style={styles.center}>
              {s.cameraNeeded}
            </AppText>
            {permission === null || permission.canAskAgain ? (
              <Button title={s.allowCamera} onPress={requestPermission} />
            ) : (
              <Button title={s.openPhoneSettings} variant="secondary" onPress={() => Linking.openSettings()} />
            )}
          </View>
        )}
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={s.closeScanner}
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
