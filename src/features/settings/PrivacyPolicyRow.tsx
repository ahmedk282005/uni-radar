import { Linking, Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { showMessage } from "@/lib/dialogs";
import { useLanguage, useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { privacyPolicyUrl } from "./privacy-policy";
import { settingsStrings } from "./strings";

// Settings → About: the privacy policy (#156), in the app's language. It replaced the PayPal
// donation row (owner, Dec 9): without donations a friends-only app needs no Impressum.
export function PrivacyPolicyRow() {
  const { colors } = useTheme();
  const s = useStrings(settingsStrings);
  const url = privacyPolicyUrl(useLanguage());

  async function open() {
    try {
      await Linking.openURL(url);
    } catch {
      showMessage(s.couldNotOpenPage, url);
    }
  }

  return (
    <Pressable
      onPress={open}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceMuted }]}
      accessibilityRole="link"
      accessibilityHint={s.opensInBrowser}
    >
      <View style={styles.text}>
        <AppText variant="bodyStrong">{s.privacyPolicy}</AppText>
        <AppText variant="caption">{s.privacyPolicyText}</AppText>
      </View>
      <Icon name={{ ios: "arrow.up.right", android: "open_in_new" }} size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", padding: 16, gap: 8 },
  text: { flex: 1, gap: 2 },
});
