import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { haptic } from "@/lib/haptics";

import { useMyFriends } from "./MyFriendsProvider";
import type { SentRequest } from "./types";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { friendStrings } from "./strings";

// What happened after sending a request from a link: whose code it was (the first time the name
// can be shown), and "Take back" in case it's not who you expected.
export function SentRequestResult({ sent, onClose }: { sent: SentRequest; onClose: () => void }) {
  const s = useStrings(friendStrings);
  const common = useStrings(commonStrings);
  const { removeFriend } = useMyFriends();
  const [isTakingBack, setIsTakingBack] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isFriend = sent.status === "accepted";

  async function takeBack() {
    setIsTakingBack(true);
    setError(null);
    try {
      await removeFriend(sent.personId);
      haptic("success");
      onClose();
    } catch (e) {
      haptic("error");
      setError(e instanceof Error ? e.message : common.somethingWentWrong);
      setIsTakingBack(false);
    }
  }

  return (
    <Sheet
      isOpen
      onClose={onClose}
      title={isFriend ? s.areFriends(sent.displayName) : s.sentTo(sent.displayName)}
      subtitle={
        isFriend
          ? s.nowSeeEachOther
          : s.theyDecideName(sent.displayName)
      }
    >
      <View style={styles.body}>
        <Avatar userId={sent.personId} name={sent.displayName} size={56} />
        {error !== null && (
          <AppText variant="caption" tone="danger" style={styles.center}>
            {error}
          </AppText>
        )}
        <View style={styles.buttons}>
          <Button title={s.ok} onPress={onClose} disabled={isTakingBack} />
          {!isFriend && (
            <Button
              title={s.notThemTakeBack(sent.displayName)}
              variant="plain"
              onPress={takeBack}
              loading={isTakingBack}
            />
          )}
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: "center", gap: 8 },
  center: { textAlign: "center" },
  buttons: { alignSelf: "stretch", gap: 6, marginTop: 8 },
});
