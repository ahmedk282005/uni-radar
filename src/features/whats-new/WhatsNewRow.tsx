import { useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { useTheme } from "@/theme/ThemeProvider";

// Settings → About: the newest "What's new" tour again (#87).
export function WhatsNewRow() {
  const router = useRouter();
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={() => router.push("/whats-new")}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceMuted }]}
      accessibilityRole="button"
    >
      <View style={styles.text}>
        <AppText variant="bodyStrong">What's new</AppText>
        <AppText variant="caption">The newest features in a few quick cards.</AppText>
      </View>
      <Icon name={{ ios: "chevron.right", android: "chevron_right" }} size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", padding: 16, gap: 8 },
  text: { flex: 1, gap: 2 },
});
