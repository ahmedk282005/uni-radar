import { useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { settingsStrings } from "@/features/settings/strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

// Settings → About: the newest "What's new" tour again (#87).
export function WhatsNewRow() {
  const router = useRouter();
  const { colors } = useTheme();
  const s = useStrings(settingsStrings);
  return (
    <Pressable
      onPress={() => router.push("/whats-new")}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceMuted }]}
      accessibilityRole="button"
    >
      <View style={styles.text}>
        <AppText variant="bodyStrong">{s.whatsNew}</AppText>
      </View>
      <Icon name={{ ios: "chevron.right", android: "chevron_right" }} size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", padding: 16, gap: 8 },
  text: { flex: 1, gap: 2 },
});
