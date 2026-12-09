import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { KeyboardScrollView } from "@/components/ui/KeyboardScrollView";
import { DeleteAccountButton } from "@/features/account/DeleteAccountButton";
import { AddFriendSheet } from "@/features/friends/AddFriendSheet";
import { useMyFriends } from "@/features/friends/MyFriendsProvider";
import { CreateGroupForm } from "@/features/groups/CreateGroupForm";
import { InviteQrButton } from "@/features/groups/InviteQrButton";
import { JoinGroupForm } from "@/features/groups/JoinGroupForm";
import { useMyGroups } from "@/features/groups/MyGroupsProvider";
import { shareInvite } from "@/features/groups/share-invite";
import type { Group } from "@/features/groups/types";
import { useTheme } from "@/theme/ThemeProvider";

// Shown to signed-in users who have nobody to see yet: no group, no friend, no friend request.
// Joining or creating a group, or sending a friend request (#97), moves them on to the radar.
export default function GroupSetup() {
  const { colors } = useTheme();
  const { addGroup } = useMyGroups();
  const { error: friendsError, reload: reloadFriends } = useMyFriends();
  const [isAddingFriend, setIsAddingFriend] = useState(false);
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
          Join your friends' group with their code, create a new one, or add a single friend.
        </AppText>

        <View style={styles.forms}>
          <JoinGroupForm onJoined={addGroup} />
          <CreateGroupForm onCreated={setCreatedGroup} />
          {/* A couple needs no "group of two" (#97). Sending a request moves on to the radar,
              which says who you're waiting for. */}
          <Card>
            <AppText variant="heading">Just one friend?</AppText>
            <AppText variant="caption" style={styles.cardText}>
              No group needed: add them with their friend code.
            </AppText>
            <Button title="Add a friend" variant="secondary" onPress={() => setIsAddingFriend(true)} style={styles.cardButton} />
          </Card>
          {/* Friends who couldn't be loaded may be why you're here instead of on the radar. */}
          {friendsError !== null && (
            <View style={styles.friendsError}>
              <AppText variant="caption" style={styles.flex}>
                {friendsError}
              </AppText>
              <Button title="Try again" variant="plain" onPress={reloadFriends} />
            </View>
          )}
        </View>

        {/* Settings is only reachable with a group (see the root layout), so this is the place
            to delete an account that never joined one. */}
        <Card padded={false} style={styles.deleteAccount}>
          <DeleteAccountButton />
        </Card>
      </KeyboardScrollView>
      <AddFriendSheet isOpen={isAddingFriend} onClose={() => setIsAddingFriend(false)} />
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
  cardText: { marginTop: 4 },
  cardButton: { marginTop: 14 },
  friendsError: { flexDirection: "row", alignItems: "center" },
  flex: { flex: 1 },
  deleteAccount: { marginTop: 24 },
  code: { marginVertical: 12, fontSize: 40, lineHeight: 48, fontWeight: "800", letterSpacing: 8 },
  buttons: { alignSelf: "stretch", gap: 10, marginBottom: 4 },
});
