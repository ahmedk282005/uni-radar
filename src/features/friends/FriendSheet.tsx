import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { confirmAction } from "@/lib/dialogs";
import { haptic } from "@/lib/haptics";

import { dayText } from "./friend-list";
import { useMyFriends } from "./MyFriendsProvider";

// Who the sheet is about: a friend, or someone you sent a request to.
export type FriendSheetPerson =
  | { kind: "friend"; id: string; name: string; since: Date | null; statusText: string | null }
  | { kind: "outgoing"; id: string; name: string; sentAt: Date };

// Tapping someone in the Friends list (#97): remove a friend (after a confirmation), or take back
// a request you sent. Both end at once on both sides.
export function FriendSheet({ person, onClose }: { person: FriendSheetPerson | null; onClose: () => void }) {
  const { removeFriend } = useMyFriends();
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    setError(null);
    onClose();
  }

  async function remove(id: string) {
    setIsBusy(true);
    setError(null);
    try {
      await removeFriend(id);
      haptic("success");
      close();
    } catch (e) {
      haptic("error");
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setIsBusy(false);
    }
  }

  const now = new Date();
  const subtitle =
    person === null
      ? undefined
      : person.kind === "friend"
        ? [person.statusText, person.since === null ? null : `Friends since ${dayText(person.since, now)}`]
            .filter(Boolean)
            .join(" · ")
        : `Request sent ${dayText(person.sentAt, now)}. ${person.name} decides; nothing is shared until they say yes.`;

  function confirmRemove(id: string, name: string) {
    confirmAction({
      title: `Remove ${name}?`,
      message: `You and ${name} stop seeing each other. You can add each other again with a friend code.`,
      confirmLabel: "Remove",
      isDestructive: true,
      onConfirm: () => remove(id),
    });
  }

  // Always rendered, so the sheet can slide away; its content goes with the person.
  return (
    <Sheet isOpen={person !== null} onClose={close} title={person?.name ?? ""} subtitle={subtitle}>
      {person !== null && (
        <View style={styles.body}>
          <Avatar userId={person.id} name={person.name} size={56} />
          {error !== null && (
            <AppText variant="caption" tone="danger" style={styles.center}>
              {error}
            </AppText>
          )}
          {person.kind === "friend" ? (
            <Button
              title="Remove friend"
              variant="danger"
              onPress={() => confirmRemove(person.id, person.name)}
              loading={isBusy}
            />
          ) : (
            <Button title="Take back request" variant="danger" onPress={() => remove(person.id)} loading={isBusy} />
          )}
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: "center", gap: 8 },
  center: { textAlign: "center" },
});
