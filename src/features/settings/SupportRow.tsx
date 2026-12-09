import { Linking, Platform, Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { showMessage } from "@/lib/dialogs";
import { settingsStrings } from "./strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

const PAYPAL_URL = "https://www.paypal.me/Ahmedkhamis05";

// Apple only allows donation links in iOS apps for registered nonprofits, so the iPhone app
// leaves the row out (Android and the web keep it).
export const CAN_ASK_FOR_SUPPORT = Platform.OS !== "ios";

// Settings → About: an optional PayPal donation.
export function SupportRow() {
  const { colors } = useTheme();
  const s = useStrings(settingsStrings);

  async function openPayPal() {
    try {
      await Linking.openURL(PAYPAL_URL);
    } catch {
      showMessage(s.couldNotOpenPayPal, PAYPAL_URL);
    }
  }

  return (
    <Pressable
      onPress={openPayPal}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceMuted }]}
      accessibilityRole="link"
      accessibilityHint={s.opensPayPal}
    >
      <View style={styles.text}>
        <AppText variant="bodyStrong">{s.support}</AppText>
        <AppText variant="caption">{s.supportText}</AppText>
      </View>
      <Icon name={{ ios: "arrow.up.right", android: "open_in_new" }} size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", padding: 16, gap: 8 },
  text: { flex: 1, gap: 2 },
});
