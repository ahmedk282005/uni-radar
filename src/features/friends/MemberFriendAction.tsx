import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { haptic } from "@/lib/haptics";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";

import { friendRelation } from "./friend-list";
import { useMyFriends } from "./MyFriendsProvider";
import { friendStrings } from "./strings";

// The friend part of a group member's sheet (owner, Dec 11): one button that fits how you and
// they stand right now. No code needed: the database only lets you ask people from a group you
// share (send_friend_request_to_member). Removing a friend or taking a request back stays in
// Groups → Friends, so this sheet stays short.
export function MemberFriendAction({ id, name }: { id: string; name: string }) {
  const s = useStrings(friendStrings);
  const common = useStrings(commonStrings);
  const { friends, incoming, outgoing, sendRequestToMember, answerRequest } = useMyFriends();
  const relation = friendRelation(id, friends, [...incoming, ...outgoing]);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The lists update at once, so the button turns into its next state by itself.
  async function run(action: () => Promise<unknown>) {
    setIsBusy(true);
    setError(null);
    try {
      await action();
      haptic("success");
    } catch (e) {
      haptic("error");
      setError(e instanceof Error ? e.message : common.somethingWentWrong);
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <View style={styles.body}>
      {relation === "none" && (
        <Button
          title={s.addFriend}
          accessibilityLabel={s.addFriendLabel(name)}
          onPress={() => run(() => sendRequestToMember(id))}
          loading={isBusy}
          style={styles.button}
        />
      )}
      {relation === "incoming" && (
        <>
          <AppText variant="caption" tone="muted" style={styles.center}>
            {s.asksYou(name)}
          </AppText>
          <Button
            title={s.accept}
            accessibilityLabel={s.acceptRequestLabel(name)}
            onPress={() => run(() => answerRequest(id, true))}
            loading={isBusy}
            style={styles.button}
          />
        </>
      )}
      {relation === "outgoing" && (
        <AppText variant="caption" tone="muted" style={styles.center}>
          {s.waitingForAnswer(name)}
        </AppText>
      )}
      {relation === "friend" && (
        <AppText variant="caption" tone="here" style={styles.center}>
          {s.youAreFriends}
        </AppText>
      )}
      {error !== null && (
        <AppText variant="caption" tone="danger" style={styles.center}>
          {error}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { alignSelf: "stretch", alignItems: "center", gap: 8 },
  button: { alignSelf: "stretch" },
  center: { textAlign: "center" },
});
