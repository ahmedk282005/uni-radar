import { useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { useTheme } from "@/theme/ThemeProvider";

// Settings row in the web version, in place of the app's automatic detection switch.
export function StatusLinkRow() {
  const router = useRouter();
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={() => router.push("/iphone-setup")}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceMuted }]}
      accessibilityRole="button"
    >
      <View style={styles.text}>
        <AppText variant="bodyStrong">Automatic status (iPhone Shortcuts)</AppText>
        <AppText variant="caption">Set up or change your arrive and leave automations</AppText>
      </View>
      <Icon name={{ ios: "chevron.right", android: "chevron_right" }} size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", padding: 16, gap: 8 },
  text: { flex: 1, gap: 2 },
});
