import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { PersonSafetyButtons } from "@/features/safety/PersonSafetyButtons";
import { haptic } from "@/lib/haptics";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { friendStrings } from "./strings";
import { useTheme } from "@/theme/ThemeProvider";

import { useMyFriends } from "./MyFriendsProvider";
import type { FriendRequest } from "./types";

// "Jonas wants to be friends on Campus Radar" with Accept / Not now, on the Groups tab and the
// radar (#97). "Not now" is silent: Jonas keeps seeing "Request sent" until it expires.
export function FriendRequestCard({ request }: { request: FriendRequest }) {
  const s = useStrings(friendStrings);
  const common = useStrings(commonStrings);
  const { colors } = useTheme();
  const { answerRequest, reload } = useMyFriends();
  const [busy, setBusy] = useState<"accept" | "decline" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function answer(accept: boolean) {
    setBusy(accept ? "accept" : "decline");
    setError(null);
    try {
      await answerRequest(request.personId, accept);
      haptic(accept ? "success" : "tap");
      // The card disappears with the request, so there's nothing to reset.
    } catch (e) {
      haptic("error");
      setError(e instanceof Error ? e.message : common.somethingWentWrong);
      setBusy(null);
    }
  }

  return (
    <View style={[styles.card, { backgroundColor: colors.accentSoft, borderColor: colors.border }]}>
      <View style={styles.who} accessible accessibilityLabel={s.wantsToBeFriendsLabel(request.displayName)}>
        <Avatar userId={request.personId} name={request.displayName} size={40} />
        <View style={styles.text}>
          <AppText variant="bodyStrong" numberOfLines={1}>
            {request.displayName}
          </AppText>
          <AppText variant="caption" tone="default">
            {s.wantsToBeFriends}
          </AppText>
        </View>
      </View>
      {error !== null && (
        <AppText variant="caption" tone="danger" style={styles.error}>
          {error}
        </AppText>
      )}
      <View style={styles.buttons}>
        <Button
          title={s.accept}
          onPress={() => answer(true)}
          loading={busy === "accept"}
          disabled={busy !== null}
          style={styles.flex}
          accessibilityLabel={s.acceptLabel(request.displayName)}
        />
        <Button
          title={s.notNow}
          variant="secondary"
          onPress={() => answer(false)}
          loading={busy === "decline"}
          disabled={busy !== null}
          style={styles.flex}
          accessibilityLabel={s.notNowLabel(request.displayName)}
        />
      </View>
      {/* A request from someone unwanted can be harassment too (#173). */}
      <PersonSafetyButtons id={request.personId} name={request.displayName} onBlocked={reload} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 12 },
  who: { flexDirection: "row", alignItems: "center", gap: 14 },
  text: { flex: 1, gap: 2 },
  error: { marginTop: -4 },
  buttons: { flexDirection: "row", gap: 10 },
  flex: { flex: 1 },
});
