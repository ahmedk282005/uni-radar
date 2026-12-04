import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { KeyboardScrollView } from "@/components/ui/KeyboardScrollView";
import { DeleteAccountButton } from "@/features/account/DeleteAccountButton";
import { CreateGroupForm } from "@/features/groups/CreateGroupForm";
import { InviteQrButton } from "@/features/groups/InviteQrButton";
import { JoinGroupForm } from "@/features/groups/JoinGroupForm";
import { useMyGroups } from "@/features/groups/MyGroupsProvider";
import { shareInvite } from "@/features/groups/share-invite";
import type { Group } from "@/features/groups/types";
import { useTheme } from "@/theme/ThemeProvider";

// Shown to signed-in users who aren't in a group yet.
export default function GroupSetup() {
  const { colors } = useTheme();
  const { addGroup } = useMyGroups();
  // Set right after creating, so the new code is shown before moving on to the radar.
  const [createdGroup, setCreatedGroup] = useState<Group | null>(null);

  if (createdGroup !== null) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <AppText variant="title" style={styles.center} accessibilityRole="header">
          "{createdGroup.name}" is ready
        </AppText>
        <AppText tone="muted" style={styles.center}>
          Send this code to your friends so they can join:
        </AppText>
        <AppText style={[styles.code, { color: colors.primary }]} selectable>
          {createdGroup.inviteCode}
        </AppText>
        <View style={styles.buttons}>
          <Button title="Share code" onPress={() => shareInvite(createdGroup)} />
          <InviteQrButton group={createdGroup} variant="secondary" />
          {/* The root layout moves on to the radar once the group is in the list. */}
          <Button title="Continue" variant="secondary" onPress={() => addGroup(createdGroup)} />
        </View>
        <AppText variant="caption" style={styles.center}>
          You'll also find the code in the Groups tab.
        </AppText>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <KeyboardScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <AppText variant="hero" accessibilityRole="header">
          Find your people
        </AppText>
        <AppText tone="muted" style={styles.intro}>
          Uni Radar works inside private groups. Join your friends' group with their code, or create
          a new one.
        </AppText>

        <View style={styles.forms}>
          <JoinGroupForm onJoined={addGroup} />
          <CreateGroupForm onCreated={setCreatedGroup} />
        </View>

        {/* Settings is only reachable with a group (see the root layout), so this is the place
            to delete an account that never joined one. */}
        <Card padded={false} style={styles.deleteAccount}>
          <DeleteAccountButton />
        </Card>
      </KeyboardScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { flexGrow: 1, padding: 20, paddingTop: 24 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 12 },
  center: { textAlign: "center" },
  intro: { marginTop: 8, marginBottom: 24 },
  forms: { gap: 12 },
  deleteAccount: { marginTop: 24 },
  code: { marginVertical: 12, fontSize: 40, lineHeight: 48, fontWeight: "800", letterSpacing: 8 },
  buttons: { alignSelf: "stretch", gap: 10, marginBottom: 4 },
});
