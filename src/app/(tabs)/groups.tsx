import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { CreateGroupForm } from "@/features/groups/CreateGroupForm";
import { JoinGroupForm } from "@/features/groups/JoinGroupForm";
import { useMyGroups } from "@/features/groups/MyGroupsProvider";
import type { Group } from "@/features/groups/types";

export default function Groups() {
  const router = useRouter();
  const { groups, selectedGroup, addGroup } = useMyGroups();

  function handleJoined(group: Group) {
    addGroup(group);
    // Straight to the radar of the group just joined.
    router.navigate("/");
  }

  function handleCreated(group: Group) {
    addGroup(group);
    // The detail screen shows the new invite code to share.
    router.push(`/group/${group.id}`);
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.sectionTitle}>Your groups</Text>
      <View style={styles.list}>
        {groups.map((group, index) => (
          <Pressable
            key={group.id}
            onPress={() => router.push(`/group/${group.id}`)}
            style={({ pressed }) => [
              styles.row,
              index > 0 && styles.rowBorder,
              pressed && styles.rowPressed,
            ]}
            accessibilityRole="button"
          >
            <View style={styles.rowText}>
              <Text style={styles.groupName}>{group.name}</Text>
              {group.id === selectedGroup?.id && <Text style={styles.onRadar}>On the radar</Text>}
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.sectionTitle}>Add a group</Text>
      <View style={styles.forms}>
        <JoinGroupForm onJoined={handleJoined} />
        <CreateGroupForm onCreated={handleCreated} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f2f2f4" },
  content: { paddingVertical: 16 },
  sectionTitle: {
    marginHorizontal: 16,
    marginBottom: 6,
    fontSize: 13,
    fontWeight: "600",
    color: "#666666",
    textTransform: "uppercase",
  },
  list: { marginBottom: 24, backgroundColor: "#ffffff" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "#dddddd" },
  rowPressed: { backgroundColor: "#f0f0f0" },
  rowText: { flex: 1 },
  groupName: { fontSize: 17 },
  onRadar: { marginTop: 2, fontSize: 13, color: "#1a73e8" },
  chevron: { fontSize: 22, color: "#999999" },
  forms: { paddingHorizontal: 16 },
});
