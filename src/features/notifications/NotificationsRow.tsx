import { useEffect, useState } from "react";
import { ActivityIndicator, Linking, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { TitleWithInfo } from "@/components/ui/InfoButton";
import { Toggle } from "@/components/ui/Toggle";
import { showMessage } from "@/lib/dialogs";
import { useStrings } from "@/lib/i18n/strings";
import { notificationStrings } from "./strings";
import { useTheme } from "@/theme/ThemeProvider";

import { sendTestNotification } from "./notifications-api";
import { PUSH_SUPPORTED, readNotificationsState, turnOffNotifications, turnOnNotifications } from "./push-registration";
import type { NotificationsState } from "./push-token";

type NotificationsRowProps = {
  userId: string;
};


// Settings → Notifications: opt in on this phone (#23).
export function NotificationsRow({ userId }: NotificationsRowProps) {
  const { colors } = useTheme();
  const s = useStrings(notificationStrings);
  // null until loaded.
  const [state, setState] = useState<NotificationsState | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    readNotificationsState(userId)
      .then(setState)
      .catch(() => setState("off"));
  }, [userId]);

  if (!PUSH_SUPPORTED) {
    // The web version, i.e. iPhones for now. Guidance where it's needed, not on the download page.
    return (
      <View style={styles.webRow}>
        <AppText variant="bodyStrong">{s.notifications}</AppText>
        <AppText variant="caption">{s.comingWithIphoneApp}</AppText>
      </View>
    );
  }

  async function handleChange(value: boolean) {
    setIsBusy(true);
    setError(null);
    try {
      if (value) {
        setState(await turnOnNotifications(userId));
      } else {
        await turnOffNotifications(userId);
        setState("off");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : s.somethingWentWrong);
    } finally {
      setIsBusy(false);
    }
  }

  async function handleTest() {
    setIsBusy(true);
    setError(null);
    try {
      const sent = await sendTestNotification();
      if (sent === 0) {
        setError(s.serverDoesNotKnowPhone);
      } else {
        showMessage(s.testSent, s.testSentText);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : s.couldNotSendTest);
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <View style={styles.row}>
      <View style={styles.line}>
        <View style={styles.text}>
          <TitleWithInfo title={s.notifications} tuck info={{ title: s.notifications, text: [s.notificationsInfo1, s.notificationsInfo2] }} />
          {/* Only a problem gets a line; what notifications do is behind the ⓘ (#117). */}
          {state === "blocked" && <AppText variant="caption">{s.blockedInSettings}</AppText>}
        </View>
        {(state === null || isBusy) && <ActivityIndicator style={styles.spinner} color={colors.primary} />}
        <Toggle
          // "Blocked" counts as on: it was turned on here, only the phone stops it.
          value={state === "on" || state === "blocked"}
          onValueChange={handleChange}
          disabled={state === null || isBusy}
          accessibilityLabel={s.notifications}
        />
      </View>
      {state === "on" && <Button title={s.sendTest} variant="plain" onPress={handleTest} disabled={isBusy} />}
      {state === "blocked" && (
        <Button title={s.openPhoneSettings} variant="secondary" onPress={() => Linking.openSettings()} style={styles.settingsButton} />
      )}
      {error !== null && (
        <AppText variant="caption" tone="danger" style={styles.error}>
          {error}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  webRow: { padding: 16, gap: 2 },
  // Less padding than other rows: the title line brings 11 pt of its own above and below, the
  // room its ⓘ's touch area needs (TitleWithInfo `tuck`).
  row: { paddingHorizontal: 16, paddingVertical: 5, alignItems: "flex-start" },
  line: { flexDirection: "row", alignItems: "center", alignSelf: "stretch" },
  text: { flex: 1, paddingRight: 8, paddingVertical: 11, gap: 2 },
  spinner: { marginRight: 8 },
  settingsButton: { marginBottom: 11 },
  error: { marginBottom: 11 },
});
