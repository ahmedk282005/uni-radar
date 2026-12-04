import { useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { useTheme } from "@/theme/ThemeProvider";

// Settings → About: opens the page that explains the app again.
export function HowItWorksRow() {
  const router = useRouter();
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={() => router.push("/how-it-works")}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceMuted }]}
      accessibilityRole="button"
    >
      <View style={styles.text}>
        <AppText variant="bodyStrong">How Uni Radar works</AppText>
        <AppText variant="caption">Colours, notes, plans, privacy, and the tips again.</AppText>
      </View>
      <Icon name={{ ios: "chevron.right", android: "chevron_right" }} size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", padding: 16, gap: 8 },
  text: { flex: 1, gap: 2 },
});
