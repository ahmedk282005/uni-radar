import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { PersonSafetyButtons } from "@/features/safety/PersonSafetyButtons";
import { confirmAction } from "@/lib/dialogs";
import { haptic } from "@/lib/haptics";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { isSameDay } from "@/lib/time";

import { shortDate } from "./friend-list";
import { useMyFriends } from "./MyFriendsProvider";
import { friendStrings } from "./strings";

// Who the sheet is about: a friend, or someone you sent a request to.
export type FriendSheetPerson =
  | { kind: "friend"; id: string; name: string; since: Date | null; statusText: string | null }
  | { kind: "outgoing"; id: string; name: string; sentAt: Date };

// Tapping someone in the Friends list (#97): remove a friend (after a confirmation), or take back
// a request you sent. Both end at once on both sides.
export function FriendSheet({ person, onClose }: { person: FriendSheetPerson | null; onClose: () => void }) {
  const s = useStrings(friendStrings);
  const common = useStrings(commonStrings);
  const { removeFriend, reload } = useMyFriends();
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
      setError(e instanceof Error ? e.message : common.somethingWentWrong);
    } finally {
      setIsBusy(false);
    }
  }

  const now = new Date();
  const subtitle =
    person === null
      ? undefined
      : person.kind === "friend"
        ? [person.statusText, person.since === null ? null : s.friendsSince(shortDate(person.since), isSameDay(person.since, now))]
            .filter(Boolean)
            .join(" · ")
        : s.requestSentOn(shortDate(person.sentAt), isSameDay(person.sentAt, now), person.name);

  function confirmRemove(id: string, name: string) {
    confirmAction({
      title: s.removeTitle(name),
      message: s.removeMessage(name),
      confirmLabel: s.remove,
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
              title={s.removeFriend}
              variant="danger"
              onPress={() => confirmRemove(person.id, person.name)}
              loading={isBusy}
            />
          ) : (
            <Button title={s.takeBackRequest} variant="danger" onPress={() => remove(person.id)} loading={isBusy} />
          )}
          {/* #173: blocking also ends the friendship, so the list reloads. */}
          <PersonSafetyButtons
            id={person.id}
            name={person.name}
            onBlocked={() => {
              reload();
              close();
            }}
          />
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: "center", gap: 8 },
  center: { textAlign: "center" },
});
