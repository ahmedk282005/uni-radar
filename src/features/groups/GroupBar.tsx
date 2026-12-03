import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useMyGroups } from "./MyGroupsProvider";
import { shareInvite } from "./share-invite";

// Top of the radar: which group is shown (a switcher when there are several) and its invite code.
export function GroupBar() {
  const { groups, selectedGroup, selectGroup } = useMyGroups();
  if (selectedGroup === null) {
    return null;
  }

  return (
    <View style={styles.bar}>
      {groups.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips}>
          {groups.map((group) => {
            const isSelected = group.id === selectedGroup.id;
            return (
              <Pressable
                key={group.id}
                onPress={() => selectGroup(group.id)}
                style={[styles.chip, isSelected && styles.chipSelected]}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
              >
                <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                  {group.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
      <View style={styles.row}>
        <View style={styles.text}>
          {groups.length === 1 && <Text style={styles.name}>{selectedGroup.name}</Text>}
          <Text style={styles.code} selectable>
            Invite code: {selectedGroup.inviteCode}
          </Text>
        </View>
        <Pressable onPress={() => shareInvite(selectedGroup)} hitSlop={8}>
          <Text style={styles.link}>Share</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#f4f6f8",
  },
  chips: {
    marginBottom: 10,
    marginHorizontal: -16,
    paddingHorizontal: 16,
  },
  chip: {
    marginRight: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#c9ced6",
    backgroundColor: "#ffffff",
  },
  chipSelected: {
    borderColor: "#1a73e8",
    backgroundColor: "#1a73e8",
  },
  chipText: {
    fontSize: 15,
    color: "#333333",
  },
  chipTextSelected: {
    color: "#ffffff",
    fontWeight: "600",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  text: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: "600",
  },
  code: {
    marginTop: 2,
    fontSize: 14,
    color: "#555555",
  },
  link: {
    color: "#1a73e8",
    fontSize: 16,
  },
});
