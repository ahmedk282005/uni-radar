import { useState } from "react";
import { Button, ScrollView, StyleSheet, Text, View } from "react-native";

import { DeleteAccountButton } from "@/features/account/DeleteAccountButton";
import { CreateGroupForm } from "@/features/groups/CreateGroupForm";
import { JoinGroupForm } from "@/features/groups/JoinGroupForm";
import { useMyGroups } from "@/features/groups/MyGroupsProvider";
import { shareInvite } from "@/features/groups/share-invite";
import type { Group } from "@/features/groups/types";

// Shown to signed-in users who aren't in a group yet.
export default function GroupSetup() {
  const { addGroup } = useMyGroups();
  // Set right after creating, so the new code is shown before moving on to the radar.
  const [createdGroup, setCreatedGroup] = useState<Group | null>(null);

  if (createdGroup !== null) {
    return (
      <View style={styles.centered}>
        <Text style={styles.title}>"{createdGroup.name}" is ready</Text>
        <Text style={styles.hint}>Send this code to your friends so they can join:</Text>
        <Text style={styles.code} selectable>
          {createdGroup.inviteCode}
        </Text>
        <View style={styles.buttonRow}>
          <Button title="Share code" onPress={() => shareInvite(createdGroup)} />
        </View>
        <View style={styles.buttonRow}>
          {/* The root layout moves on to the radar once the group is in the list. */}
          <Button title="Continue" onPress={() => addGroup(createdGroup)} />
        </View>
        <Text style={styles.hint}>You'll also find the code in the Groups tab.</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.intro}>
        Uni Radar works inside private groups. Join your friends' group with their code, or
        create a new one.
      </Text>

      <JoinGroupForm onJoined={addGroup} />
      <CreateGroupForm onCreated={setCreatedGroup} />

      {/* Settings is only reachable with a group (see the root layout), so this is the place
          to delete an account that never joined one. */}
      <View style={styles.deleteAccount}>
        <DeleteAccountButton />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 24,
    backgroundColor: "#ffffff",
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#ffffff",
  },
  intro: {
    marginBottom: 24,
    fontSize: 15,
    color: "#444444",
    textAlign: "center",
  },
  deleteAccount: {
    marginTop: 12,
    marginHorizontal: -16,
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    textAlign: "center",
  },
  hint: {
    marginTop: 12,
    fontSize: 15,
    color: "#666666",
    textAlign: "center",
  },
  code: {
    marginVertical: 20,
    fontSize: 36,
    fontWeight: "bold",
    letterSpacing: 6,
  },
  buttonRow: {
    marginTop: 8,
    minWidth: 200,
  },
});
