import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { Card, Divider, SectionTitle } from "@/components/ui/Card";
import { CreateGroupForm } from "@/features/groups/CreateGroupForm";
import { JoinGroupForm } from "@/features/groups/JoinGroupForm";
import { useMyGroups } from "@/features/groups/MyGroupsProvider";
import type { Group } from "@/features/groups/types";
import { useTheme } from "@/theme/ThemeProvider";

export default function Groups() {
  const router = useRouter();
  const { colors } = useTheme();
  const { groups, addGroup } = useMyGroups();

  function handleJoined(group: Group) {
    addGroup(group);
    // Straight to the radar, where the new friends now show up.
    router.navigate("/");
  }

  function handleCreated(group: Group) {
    addGroup(group);
    // The detail screen shows the new invite code to share.
    router.push(`/group/${group.id}`);
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <SectionTitle title="Your groups" />
      <Card padded={false}>
        {groups.map((group, index) => (
          <View key={group.id}>
            {index > 0 && <Divider />}
            <Pressable
              onPress={() => router.push(`/group/${group.id}`)}
              style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceMuted }]}
              accessibilityRole="button"
              accessibilityHint="Invite code, rename, leave"
            >
              <View style={styles.rowText}>
                <AppText variant="bodyStrong">{group.name}</AppText>
                <AppText variant="caption">Invite code {group.inviteCode}</AppText>
              </View>
              <Icon name={{ ios: "chevron.right", android: "chevron_right" }} size={18} color={colors.textMuted} />
            </Pressable>
          </View>
        ))}
      </Card>

      <SectionTitle title="Add a group" />
      <View style={styles.forms}>
        <JoinGroupForm onJoined={handleJoined} />
        <CreateGroupForm onCreated={handleCreated} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  row: { minHeight: 64, flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12 },
  rowText: { flex: 1, gap: 2 },
  forms: { gap: 12 },
});
