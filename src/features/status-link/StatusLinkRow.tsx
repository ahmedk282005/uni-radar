import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";

// Settings row in the web version, in place of the app's automatic detection switch.
export function StatusLinkRow() {
  const router = useRouter();
  return (
    <Pressable onPress={() => router.push("/iphone-setup")} style={styles.row}>
      <Text style={styles.label}>Automatic status (iPhone Shortcuts)</Text>
      <Text style={styles.hint}>Set up or change your arrive and leave automations ›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 16, paddingVertical: 14 },
  label: { fontSize: 16 },
  hint: { marginTop: 2, fontSize: 14, color: "#1a73e8" },
});
