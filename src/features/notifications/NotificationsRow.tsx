import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, AppState, Linking, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Toggle";
import { confirmAction, showMessage } from "@/lib/dialogs";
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

  const reload = useCallback(() => {
    readNotificationsState(userId)
      .then(setState)
      .catch(() => setState("off"));
  }, [userId]);

  // On opening, and again when the app comes back, e.g. from the phone's settings after "Open
  // phone settings": otherwise "Blocked" stayed until a restart (owner, Dec 15).
  useEffect(() => {
    reload();
    const subscription = AppState.addEventListener("change", (appState) => {
      if (appState === "active") reload();
    });
    return () => subscription.remove();
  }, [reload]);

  if (!PUSH_SUPPORTED) {
    // The web version, i.e. iPhones for now. Guidance where it's needed, not on the download page.
    return (
      <View style={styles.webRow}>
        <AppText variant="bodyStrong">{s.pushNotifications}</AppText>
        <AppText variant="caption">{s.comingWithIphoneApp}</AppText>
      </View>
    );
  }

  // Turning off asks first, like the TUNE switch (owner, Dec 15): it's easy to miss plans and
  // pings otherwise. Turning on happens at once.
  function onToggle(value: boolean) {
    if (value) {
      void handleChange(true);
      return;
    }
    confirmAction({
      title: s.turnOffTitle,
      message: s.turnOffText,
      confirmLabel: s.turnOff,
      onConfirm: () => void handleChange(false),
    });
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
          <AppText variant="bodyStrong">{s.pushNotifications}</AppText>
          {/* Only a problem gets a line; what notifications do is behind the ⓘ (#117). */}
          {state === "blocked" && <AppText variant="caption">{s.blockedInSettings}</AppText>}
        </View>
        {(state === null || isBusy) && <ActivityIndicator style={styles.spinner} color={colors.primary} />}
        <Toggle
          // "Blocked" counts as on: it was turned on here, only the phone stops it.
          value={state === "on" || state === "blocked"}
          onValueChange={onToggle}
          disabled={state === null || isBusy}
          accessibilityLabel={s.pushNotifications}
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
  // 5 + 11 pt above and below the title: the same height as the switch rows with an ⓘ.
  row: { paddingHorizontal: 16, paddingVertical: 5, alignItems: "flex-start" },
  line: { flexDirection: "row", alignItems: "center", alignSelf: "stretch" },
  text: { flex: 1, paddingRight: 8, paddingVertical: 11, gap: 2 },
  spinner: { marginRight: 8 },
  settingsButton: { marginBottom: 11 },
  error: { marginBottom: 11 },
});
