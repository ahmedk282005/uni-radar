import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { useEmailConfirmation } from "@/features/auth/EmailConfirmationProvider";
import { usePasswordRecovery } from "@/features/auth/PasswordRecoveryProvider";
import { useSession } from "@/features/auth/SessionProvider";
import { useMyGroups } from "@/features/groups/MyGroupsProvider";
import { usePendingInvite } from "@/features/groups/PendingInviteProvider";
import { haptic } from "@/lib/haptics";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { friendStrings } from "./strings";
import { useTheme } from "@/theme/ThemeProvider";

import { useMyFriends } from "./MyFriendsProvider";
import { usePendingFriendLink } from "./PendingFriendLinkProvider";
import { SentRequestResult } from "./SentRequestResult";
import type { SentRequest } from "./types";

// "Send a friend request?" after opening someone's friend link (#97). Asks first instead of
// sending at once: a link can come from anyone, and if they accept, they see when you're at uni.
// The code can't tell us whose it is (codes can't be looked up), so the name only shows once the
// request is sent, with a way to take it back if it's not who you expected.
// Shown only to signed-in people, so a link opened before signing up waits for the account.
export function FriendLinkSheet() {
  const s = useStrings(friendStrings);
  const common = useStrings(commonStrings);
  const { colors } = useTheme();
  const { pendingFriendCode, clearPendingFriendCode } = usePendingFriendLink();
  const { pendingCode: pendingGroupCode } = usePendingInvite();
  const { isLoading: isGroupLoading } = useMyGroups();
  const { isLoading: isFriendsLoading, sendRequest } = useMyFriends();
  const { session } = useSession();
  const { isRecovering } = usePasswordRecovery();
  const { isConfirming } = useEmailConfirmation();
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<SentRequest | null>(null);

  if (sent !== null) {
    return <SentRequestResult sent={sent} onClose={() => setSent(null)} />;
  }

  // Waits while an email link has the screen, until the lists are known, and for a "Join this
  // group?" question that came first.
  const canAsk =
    session !== null &&
    !isRecovering &&
    !isConfirming &&
    !isGroupLoading &&
    !isFriendsLoading &&
    pendingGroupCode === null;
  if (pendingFriendCode === null || !canAsk) {
    return null;
  }

  function close() {
    setError(null);
    clearPendingFriendCode();
  }

  async function send(code: string) {
    setIsSending(true);
    setError(null);
    try {
      const result = await sendRequest(code);
      haptic("success");
      clearPendingFriendCode();
      setSent(result);
    } catch (e) {
      haptic("error");
      setError(e instanceof Error ? e.message : common.somethingWentWrong);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <Sheet
      isOpen
      onClose={close}
      title={s.sendRequestTitle}
      subtitle={s.sendRequestSubtitle}
    >
      <View style={styles.body}>
        <AppText variant="caption">{s.friendCode}</AppText>
        <AppText style={[styles.code, { color: colors.primary }]}>{pendingFriendCode}</AppText>
        {error !== null && (
          <AppText variant="caption" tone="danger" style={styles.error}>
            {error}
          </AppText>
        )}
        <View style={styles.buttons}>
          <Button title={s.sendRequest} onPress={() => send(pendingFriendCode)} loading={isSending} />
          <Button title={s.notNow} variant="secondary" onPress={close} disabled={isSending} />
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: "center", gap: 4 },
  code: { fontSize: 32, lineHeight: 40, fontWeight: "800", letterSpacing: 6 },
  error: { textAlign: "center", marginTop: 4 },
  buttons: { alignSelf: "stretch", gap: 10, marginTop: 12 },
});
