import { useKeepAwake } from "expo-keep-awake";
import { StatusBar } from "expo-status-bar";
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { Barcode } from "@/components/ui/Barcode";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { IS_WEB } from "@/lib/platform";
import { useTheme } from "@/theme/ThemeProvider";

import type { LibraryCard } from "./library-card-storage";
import { walletStrings } from "./strings";
import { useFullBrightness } from "./use-full-brightness";

// The card as big as it gets, for the scanner at the library desk or the self-checkout:
// white all over (also in dark mode), so the phone shows as much light behind the bars as it
// can, at full brightness, and the screen stays on while it's open.
export function ShowCardModal({ card, onClose }: { card: LibraryCard; onClose: () => void }) {
  const { colors } = useTheme();
  const s = useStrings(walletStrings);
  const common = useStrings(commonStrings);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  // Waiting in the queue shouldn't dim or lock the screen. On the web this is the browser's
  // wake lock, which not every browser has: that only shows as the screen dimming as usual.
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  useFullBrightness();

  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <StatusBar style="dark" />
      <View
        style={[
          styles.fill,
          { backgroundColor: colors.qrLight, paddingTop: insets.top, paddingBottom: insets.bottom + 24 },
        ]}
      >
        <View style={styles.center}>
          <AppText variant="label" style={{ color: colors.qrDark }}>
            {s.libraryCard}
          </AppText>
          <Barcode
            format={card.format}
            value={card.number}
            // Full width up to the 520 pt column of the web version.
            maxWidth={Math.min(width, 520) - 24}
            height={180}
            accessibilityLabel={s.barcodeLabel(card.number)}
          />
          <AppText variant="title" selectable style={[styles.number, { color: colors.qrDark }]}>
            {card.number}
          </AppText>
        </View>
        <AppText variant="caption" style={[styles.tip, { color: colors.qrDark }]}>
          {IS_WEB
            ? s.scannerTipWeb
            : s.scannerTip}
        </AppText>
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={common.close}
          hitSlop={8}
          style={[styles.close, { top: insets.top + 12, borderColor: colors.qrDark }]}
        >
          <Icon name={{ ios: "xmark", android: "close" }} size={24} color={colors.qrDark} />
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 20 },
  number: { letterSpacing: 2, fontVariant: ["tabular-nums"] },
  tip: { textAlign: "center", marginHorizontal: 32, opacity: 0.75 },
  close: {
    position: "absolute",
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
});
