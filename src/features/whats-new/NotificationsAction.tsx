import { useEffect, useState } from "react";
import { Linking, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { useSession } from "@/features/auth/SessionProvider";
import {
  PUSH_SUPPORTED,
  readNotificationsState,
  turnOnNotifications,
} from "@/features/notifications/push-registration";
import type { NotificationsState } from "@/features/notifications/push-token";
import { notificationStrings } from "@/features/notifications/strings";
import { strings, useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { whatsNewStrings } from "./strings";

// "Turn on notifications" right on the tour card: the same opt-in as Settings → Notifications
// and the radar's card, so trying it is one tap instead of a search through Settings.
export function NotificationsAction() {
  const { colors } = useTheme();
  const s = useStrings(whatsNewStrings);
  const { session } = useSession();
  const userId = session?.user.id ?? null;
  // null until we know.
  const [state, setState] = useState<NotificationsState | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (userId === null) {
      return;
    }
    readNotificationsState(userId)
      .then(setState)
      .catch(() => setState("off"));
  }, [userId]);

  if (!PUSH_SUPPORTED || userId === null || state === null) {
    return null;
  }

  async function turnOn(id: string) {
    setIsBusy(true);
    setError(null);
    try {
      setState(await turnOnNotifications(id));
    } catch (e) {
      setError(e instanceof Error ? e.message : strings(notificationStrings).couldNotTurnOn);
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <View style={styles.wrap}>
      {state === "on" && (
        <View style={styles.done} accessibilityLiveRegion="polite">
          <Icon name={{ ios: "checkmark.circle.fill", android: "check_circle" }} size={22} color={colors.here} />
          <AppText variant="bodyStrong" tone="here">
            {s.notificationsOn}
          </AppText>
        </View>
      )}
      {state === "off" && <Button title={strings(notificationStrings).turnOnNotifications} onPress={() => turnOn(userId)} loading={isBusy} />}
      {state === "blocked" && (
        <>
          <AppText variant="caption" style={styles.center}>
            {s.phoneBlocks}
          </AppText>
          <Button title={strings(notificationStrings).openPhoneSettings} variant="secondary" onPress={() => Linking.openSettings()} />
        </>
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
  wrap: { alignSelf: "stretch", gap: 8, marginTop: 8 },
  done: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 48 },
  center: { textAlign: "center" },
});
