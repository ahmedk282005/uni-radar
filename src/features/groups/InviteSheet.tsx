import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { useEmailConfirmation } from "@/features/auth/EmailConfirmationProvider";
import { usePasswordRecovery } from "@/features/auth/PasswordRecoveryProvider";
import { useSession } from "@/features/auth/SessionProvider";
import { haptic } from "@/lib/haptics";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { joinGroup } from "./groups-api";
import { useMyGroups } from "./MyGroupsProvider";
import { usePendingInvite } from "./PendingInviteProvider";
import { groupStrings } from "./strings";

// "Join this group?" after opening an invite link or QR code. Asks first instead of joining at
// once: a link can come from anyone, and joining shows your status to that group.
// Shown only to signed-in people, so an invite opened before signing up waits until the
// account exists.
export function InviteSheet() {
  const s = useStrings(groupStrings);
  const common = useStrings(commonStrings);
  const { colors } = useTheme();
  const { pendingCode, clearPendingCode } = usePendingInvite();
  const { groups, isLoading, error: groupError, addGroup } = useMyGroups();
  const { session } = useSession();
  const { isRecovering } = usePasswordRecovery();
  const { isConfirming } = useEmailConfirmation();
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Waits while an email link has the screen, and until we know the person's groups.
  const canAsk = session !== null && !isRecovering && !isConfirming && !isLoading && groupError === null;
  if (pendingCode === null || !canAsk) {
    return null;
  }
  const existing = groups.find((group) => group.inviteCode === pendingCode);

  function close() {
    setError(null);
    clearPendingCode();
  }

  async function join(code: string) {
    setIsJoining(true);
    setError(null);
    try {
      const group = await joinGroup(code);
      haptic("success");
      addGroup(group);
      clearPendingCode();
    } catch (e) {
      haptic("error");
      setError(e instanceof Error ? e.message : common.somethingWentWrong);
    } finally {
      setIsJoining(false);
    }
  }

  if (existing !== undefined) {
    return (
      <Sheet isOpen onClose={close} title={s.alreadyIn(existing.name)}>
        <Button title={s.ok} onPress={close} />
      </Sheet>
    );
  }

  return (
    <Sheet
      isOpen
      onClose={close}
      title={s.joinThisGroup}
      subtitle={s.joinSubtitle}
    >
      <View style={styles.body}>
        <AppText variant="caption">{s.inviteCode}</AppText>
        <AppText style={[styles.code, { color: colors.primary }]}>{pendingCode}</AppText>
        {error !== null && (
          <AppText variant="caption" tone="danger" style={styles.error}>
            {error}
          </AppText>
        )}
        <View style={styles.buttons}>
          <Button title={s.joinGroup} onPress={() => join(pendingCode)} loading={isJoining} />
          <Button title={s.notNow} variant="secondary" onPress={close} disabled={isJoining} />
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
