import { Linking, Platform, Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { showMessage } from "@/lib/dialogs";
import { useTheme } from "@/theme/ThemeProvider";

const PAYPAL_URL = "https://www.paypal.me/Ahmedkhamis05";

// Apple only allows donation links in iOS apps for registered nonprofits, so the iPhone app
// leaves the row out (Android and the web keep it).
export const CAN_ASK_FOR_SUPPORT = Platform.OS !== "ios";

// Settings → About: an optional PayPal donation.
export function SupportRow() {
  const { colors } = useTheme();

  async function openPayPal() {
    try {
      await Linking.openURL(PAYPAL_URL);
    } catch {
      showMessage("Couldn't open PayPal", PAYPAL_URL);
    }
  }

  return (
    <Pressable
      onPress={openPayPal}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceMuted }]}
      accessibilityRole="link"
      accessibilityHint="Opens PayPal"
    >
      <View style={styles.text}>
        <AppText variant="bodyStrong">Support Uni Radar</AppText>
        <AppText variant="caption">Free and without ads. If you'd like to say thanks, a coffee via PayPal is welcome.</AppText>
      </View>
      <Icon name={{ ios: "arrow.up.right", android: "open_in_new" }} size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", padding: 16, gap: 8 },
  text: { flex: 1, gap: 2 },
});
