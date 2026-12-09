import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card, SectionTitle } from "@/components/ui/Card";
import { KeyboardScrollView } from "@/components/ui/KeyboardScrollView";
import { TextField } from "@/components/ui/TextField";
import { GroupMembers } from "@/features/groups/GroupMembers";
import { leaveGroup, newInviteCode, renameGroup } from "@/features/groups/groups-api";
import { MAX_GROUP_NAME_LENGTH, validateGroupName } from "@/features/groups/invite-code";
import { InviteQrButton } from "@/features/groups/InviteQrButton";
import { useMyGroups } from "@/features/groups/MyGroupsProvider";
import { shareInvite } from "@/features/groups/share-invite";
import { groupStrings } from "@/features/groups/strings";
import { useGroupMembers } from "@/features/groups/use-group-members";
import { confirmAction } from "@/lib/dialogs";
import { commonStrings } from "@/lib/i18n/common-strings";
import { strings, useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

// One group: who is in it, its invite code, its name, and leaving it. Any member may rename it or
// make a new code (small groups of friends; see the manage-groups migration).
export default function GroupDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const s = useStrings(groupStrings);
  const common = useStrings(commonStrings);
  const { groups, updateGroup, removeGroup } = useMyGroups();
  const group = groups.find((g) => g.id === Number(id)) ?? null;

  const [name, setName] = useState(group?.name ?? "");
  const [busy, setBusy] = useState<"rename" | "code" | "leave" | null>(null);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const memberList = useGroupMembers(group?.id ?? null);
  // Also for the warning when leaving: unknown (null) until the list has loaded.
  const memberCount = memberList.members?.length ?? null;

  // E.g. right after leaving it.
  if (group === null) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <AppText tone="muted">{s.notInGroup}</AppText>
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
      setMessage({ text: s.nameSaved, isError: false });
    } catch (e) {
      setMessage({ text: errorText(e), isError: true });
    } finally {
      setBusy(null);
    }
  }

  function confirmNewCode() {
    confirmAction({
      title: s.newCodeTitle,
      message: s.newCodeMessage,
      confirmLabel: s.newCode,
      onConfirm: handleNewCode,
    });
  }

  async function handleNewCode() {
    setBusy("code");
    setMessage(null);
    try {
      updateGroup(await newInviteCode(current.id));
      setMessage({ text: s.newCodeReady, isError: false });
    } catch (e) {
      setMessage({ text: errorText(e), isError: true });
    } finally {
      setBusy(null);
    }
  }

  function confirmLeave() {
    const isLast = memberCount === 1;
    confirmAction({
      title: s.leaveTitle(current.name),
      message: isLast
        ? s.leaveLastMessage
        : s.leaveMessage,
      confirmLabel: isLast ? s.leaveAndDelete : s.leave,
      isDestructive: true,
      onConfirm: handleLeave,
    });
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

  return (
    <KeyboardScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen options={{ title: current.name }} />

      <GroupMembers {...memberList} />

      <SectionTitle title={s.inviteCode} />
      <Card>
        <AppText style={[styles.code, { color: colors.primary }]} selectable accessibilityLabel={s.inviteCodeLabel(current.inviteCode.split("").join(" "))}>
          {current.inviteCode}
        </AppText>
        <AppText variant="caption" style={styles.center}>
          {s.enterOrScan}
        </AppText>
        <View style={styles.actions}>
          <Button title={s.shareCode} onPress={() => shareInvite(current)} style={styles.flex} />
          <Button
            title={s.newCode}
            variant="secondary"
            onPress={confirmNewCode}
            loading={busy === "code"}
            disabled={busy !== null}
            style={styles.flex}
          />
        </View>
        <InviteQrButton group={current} />
      </Card>

      <SectionTitle title={s.name} />
      <Card>
        <View style={styles.nameRow}>
          <TextField
            style={styles.nameField}
            value={name}
            onChangeText={(text) => {
              setName(text);
              setMessage(null);
            }}
            maxLength={MAX_GROUP_NAME_LENGTH}
            onSubmitEditing={handleRename}
            accessibilityLabel={s.groupName}
          />
          <Button
            title={common.save}
            variant="secondary"
            onPress={handleRename}
            loading={busy === "rename"}
            disabled={busy !== null || name.trim() === current.name}
          />
        </View>
      </Card>

      {message !== null && (
        <AppText variant="caption" tone={message.isError ? "danger" : "here"} style={styles.message}>
          {message.text}
        </AppText>
      )}

      <Button
        title={s.leaveGroup}
        variant="danger"
        onPress={confirmLeave}
        loading={busy === "leave"}
        disabled={busy !== null}
        style={styles.leave}
      />
    </KeyboardScrollView>
  );
}

function errorText(e: unknown): string {
  return e instanceof Error ? e.message : strings(commonStrings).somethingWentWrong;
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  code: { fontSize: 36, lineHeight: 44, fontWeight: "800", letterSpacing: 8, textAlign: "center" },
  center: { textAlign: "center", marginTop: 4 },
  actions: { marginTop: 16, flexDirection: "row", gap: 10 },
  flex: { flex: 1 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  // minWidth 0: in the web version a text input keeps its built-in width and pushed "Save" out of
  // the card; this lets it shrink to the space next to the button.
  nameField: { flex: 1, minWidth: 0 },
  message: { marginTop: 12 },
  leave: { marginTop: 32 },
});
