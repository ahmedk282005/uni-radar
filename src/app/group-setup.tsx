import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { KeyboardScrollView } from "@/components/ui/KeyboardScrollView";
import { DeleteAccountButton } from "@/features/account/DeleteAccountButton";
import { AddFriendSheet } from "@/features/friends/AddFriendSheet";
import { useSession } from "@/features/auth/SessionProvider";
import { useMyFriends } from "@/features/friends/MyFriendsProvider";
import { friendStrings } from "@/features/friends/strings";
import { CreateGroupForm } from "@/features/groups/CreateGroupForm";
import { InviteQrButton } from "@/features/groups/InviteQrButton";
import { JoinGroupForm } from "@/features/groups/JoinGroupForm";
import { rememberLookedAround } from "@/features/groups/look-around-store";
import { useMyGroups } from "@/features/groups/MyGroupsProvider";
import { shareInvite } from "@/features/groups/share-invite";
import { groupStrings } from "@/features/groups/strings";
import type { Group } from "@/features/groups/types";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

// Shown to signed-in users who have nobody to see yet: no group, no friend, no friend request.
// Joining or creating a group, or sending a friend request (#97), moves them on to the radar; so
// does "Look around first" (#268), for people who come alone and want to see the app first.
export default function GroupSetup() {
  const { colors } = useTheme();
  const s = useStrings(groupStrings);
  const common = useStrings(commonStrings);
  const friendText = useStrings(friendStrings);
  const { addGroup } = useMyGroups();
  const { session } = useSession();
  const { error: friendsError, reload: reloadFriends } = useMyFriends();
  const [isAddingFriend, setIsAddingFriend] = useState(false);
  // Set right after creating, so the new code is shown before moving on to the radar.
  const [createdGroup, setCreatedGroup] = useState<Group | null>(null);

  if (createdGroup !== null) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <AppText variant="title" style={styles.center} accessibilityRole="header">
          {s.groupIsReady(createdGroup.name)}
        </AppText>
        <AppText tone="muted" style={styles.center}>
          {s.sendThisCode}
        </AppText>
        <AppText style={[styles.code, { color: colors.primary }]} selectable>
          {createdGroup.inviteCode}
        </AppText>
        <View style={styles.buttons}>
          <Button title={s.shareCode} onPress={() => shareInvite(createdGroup)} />
          <InviteQrButton group={createdGroup} variant="secondary" />
          {/* The root layout moves on to the radar once the group is in the list. */}
          <Button title={common.continue} variant="secondary" onPress={() => addGroup(createdGroup)} />
        </View>
        <AppText variant="caption" style={styles.center}>
          {s.codeAlsoInTab}
        </AppText>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <KeyboardScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <AppText variant="hero" accessibilityRole="header">
          {s.findYourPeople}
        </AppText>
        <AppText tone="muted" style={styles.intro}>
          {s.findYourPeopleText}
        </AppText>

        <View style={styles.forms}>
          <JoinGroupForm onJoined={addGroup} />
          <CreateGroupForm onCreated={setCreatedGroup} />
          {/* A couple needs no "group of two" (#97). Sending a request moves on to the radar,
              which says who you're waiting for. */}
          <Card>
            <AppText variant="heading">{s.justOneFriend}</AppText>
            <AppText variant="caption" style={styles.cardText}>
              {s.noGroupNeeded}
            </AppText>
            <Button title={friendText.addAFriend} variant="secondary" onPress={() => setIsAddingFriend(true)} style={styles.cardButton} />
          </Card>
          {/* Friends who couldn't be loaded may be why you're here instead of on the radar. */}
          {friendsError !== null && (
            <View style={styles.friendsError}>
              <AppText variant="caption" style={styles.flex}>
                {friendsError}
              </AppText>
              <Button title={common.retry} variant="plain" onPress={reloadFriends} />
            </View>
          )}
        </View>

        {/* The root layout moves on to the radar once this is remembered. */}
        {session !== null && (
          <View style={styles.lookAround}>
            <Button title={s.lookAroundFirst} variant="plain" onPress={() => rememberLookedAround(session.user.id)} />
            <AppText variant="caption" style={styles.center}>
              {s.lookAroundFirstText}
            </AppText>
          </View>
        )}

        {/* Settings is only reachable past this screen (see the root layout), so this is the place
            to delete an account that never got past it. */}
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
  lookAround: { marginTop: 20, gap: 4, alignItems: "center" },
  deleteAccount: { marginTop: 24 },
  code: { marginVertical: 12, fontSize: 40, lineHeight: 48, fontWeight: "800", letterSpacing: 8 },
  buttons: { alignSelf: "stretch", gap: 10, marginBottom: 4 },
});
