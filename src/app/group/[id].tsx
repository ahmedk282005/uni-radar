import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Button,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { leaveGroup, newInviteCode, renameGroup } from "@/features/groups/groups-api";
import { MAX_GROUP_NAME_LENGTH, validateGroupName } from "@/features/groups/invite-code";
import { useMyGroups } from "@/features/groups/MyGroupsProvider";
import { shareInvite } from "@/features/groups/share-invite";
import { fetchMembers } from "@/features/presence/fetch-members";

// One group: its name, its invite code, and leaving it. Any member may rename it or make a new
// code (small groups of friends; see the manage-groups migration).
export default function GroupDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { groups, selectedGroup, selectGroup, updateGroup, removeGroup } = useMyGroups();
  const group = groups.find((g) => g.id === Number(id)) ?? null;

  const [name, setName] = useState(group?.name ?? "");
  const [memberCount, setMemberCount] = useState<number | null>(null);
  const [busy, setBusy] = useState<"rename" | "code" | "leave" | null>(null);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const groupId = group?.id ?? null;
  useEffect(() => {
    if (groupId === null) {
      return;
    }
    // Only for the warning when leaving; the screen works without it.
    fetchMembers(groupId)
      .then((members) => setMemberCount(members.length))
      .catch(() => setMemberCount(null));
  }, [groupId]);

  // E.g. right after leaving it.
  if (group === null) {
    return (
      <View style={styles.centered}>
        <Text style={styles.hint}>You're not in this group.</Text>
      </View>
    );
  }
  // Narrowed copy for the functions below.
  const current = group;

  async function handleRename() {
    const problem = validateGroupName(name);
    if (problem !== null) {
      setMessage({ text: problem, isError: true });
      return;
    }
    setBusy("rename");
    setMessage(null);
    try {
      const renamed = await renameGroup(current.id, name);
      updateGroup(renamed);
      setName(renamed.name);
      setMessage({ text: "Name saved.", isError: false });
    } catch (e) {
      setMessage({ text: errorText(e), isError: true });
    } finally {
      setBusy(null);
    }
  }

  function confirmNewCode() {
    Alert.alert(
      "Make a new invite code?",
      "The current code stops working. Friends already in the group stay in it.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "New code", onPress: handleNewCode },
      ],
    );
  }

  async function handleNewCode() {
    setBusy("code");
    setMessage(null);
    try {
      updateGroup(await newInviteCode(current.id));
      setMessage({ text: "New code ready. The old one no longer works.", isError: false });
    } catch (e) {
      setMessage({ text: errorText(e), isError: true });
    } finally {
      setBusy(null);
    }
  }

  function confirmLeave() {
    const isLast = memberCount === 1;
    Alert.alert(
      `Leave "${current.name}"?`,
      isLast
        ? "You're the only member, so the group is deleted."
        : "Your friends in this group won't see you any more. You can join again with the invite code.",
      [
        { text: "Cancel", style: "cancel" },
        { text: isLast ? "Leave and delete" : "Leave", style: "destructive", onPress: handleLeave },
      ],
    );
  }

  async function handleLeave() {
    setBusy("leave");
    setMessage(null);
    try {
      await leaveGroup(current.id);
    } catch (e) {
      setMessage({ text: errorText(e), isError: true });
      setBusy(null);
      return;
    }
    // Back first, then remove: with no group left, the root layout switches to group setup.
    router.back();
    removeGroup(current.id);
  }

  const isOnRadar = selectedGroup?.id === current.id;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen options={{ title: current.name }} />

      <Text style={styles.sectionTitle}>Invite code</Text>
      <View style={styles.card}>
        <Text style={styles.code} selectable>
          {current.inviteCode}
        </Text>
        <View style={styles.actions}>
          <Button title="Share code" onPress={() => shareInvite(current)} />
          {busy === "code" ? (
            <ActivityIndicator />
          ) : (
            <Button title="New code" onPress={confirmNewCode} disabled={busy !== null} />
          )}
        </View>
      </View>

      <Text style={styles.sectionTitle}>Name</Text>
      <View style={styles.card}>
        <View style={styles.nameRow}>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={(text) => {
              setName(text);
              setMessage(null);
            }}
            maxLength={MAX_GROUP_NAME_LENGTH}
            onSubmitEditing={handleRename}
            accessibilityLabel="Group name"
          />
          {busy === "rename" ? (
            <ActivityIndicator style={styles.saveButton} />
          ) : (
            <View style={styles.saveButton}>
              <Button
                title="Save"
                onPress={handleRename}
                disabled={busy !== null || name.trim() === current.name}
              />
            </View>
          )}
        </View>
      </View>

      {message !== null && (
        <Text style={[styles.message, message.isError ? styles.error : styles.success]}>
          {message.text}
        </Text>
      )}

      <View style={styles.card}>
        {!isOnRadar && (
          <Pressable
            onPress={() => {
              selectGroup(current.id);
              router.navigate("/");
            }}
            style={styles.linkRow}
            accessibilityRole="button"
          >
            <Text style={styles.link}>Show on the radar</Text>
          </Pressable>
        )}
        {busy === "leave" ? (
          <ActivityIndicator style={styles.linkRow} />
        ) : (
          <Pressable
            onPress={confirmLeave}
            disabled={busy !== null}
            style={styles.linkRow}
            accessibilityRole="button"
          >
            <Text style={styles.danger}>Leave group</Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

function errorText(e: unknown): string {
  return e instanceof Error ? e.message : "Something went wrong.";
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f2f2f4" },
  content: { paddingVertical: 16 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  hint: { fontSize: 15, color: "#666666" },
  sectionTitle: {
    marginHorizontal: 16,
    marginBottom: 6,
    fontSize: 13,
    fontWeight: "600",
    color: "#666666",
    textTransform: "uppercase",
  },
  card: { marginBottom: 24, padding: 16, backgroundColor: "#ffffff" },
  code: { fontSize: 32, fontWeight: "bold", letterSpacing: 6, textAlign: "center" },
  actions: { marginTop: 12, flexDirection: "row", justifyContent: "space-around" },
  nameRow: { flexDirection: "row", alignItems: "center" },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#cccccc",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 16,
  },
  saveButton: { marginLeft: 8, minWidth: 64, alignItems: "center" },
  message: { marginHorizontal: 16, marginTop: -12, marginBottom: 20 },
  error: { color: "#b3261e" },
  success: { color: "#1e7b34" },
  linkRow: { paddingVertical: 10 },
  link: { fontSize: 17, color: "#1a73e8" },
  danger: { fontSize: 17, color: "#b3261e" },
});
