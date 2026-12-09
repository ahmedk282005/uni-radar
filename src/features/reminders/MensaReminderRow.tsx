import { useEffect, useState } from "react";
import { Linking, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { TitleWithInfo } from "@/components/ui/InfoButton";
import { Toggle } from "@/components/ui/Toggle";
import { useStrings } from "@/lib/i18n/strings";

import { readReminderSettings, saveReminderSettings, useReminderSettings } from "./reminder-settings";
import { askReminderPermission, reminderPermission, REMINDERS_SUPPORTED, type ReminderPermission } from "./reminders";
import { reminderStrings } from "./strings";

// Settings → Notifications → "Mensa at 11:00" (#219). Off until turned on, for this phone only.
// Turning it on asks for notification permission if the phone hasn't given it yet; the reminders
// themselves are set by useReminderUpkeep, which reacts to the saved switch.
export function MensaReminderRow() {
  const s = useStrings(reminderStrings);
  const settings = useReminderSettings();
  const [permission, setPermission] = useState<ReminderPermission | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    reminderPermission()
      .then(setPermission)
      .catch(() => setPermission(null));
  }, []);

  if (!REMINDERS_SUPPORTED) {
    return null;
  }

  async function handleChange(value: boolean) {
    setIsBusy(true);
    setError(null);
    try {
      if (value) {
        const answer = await askReminderPermission();
        setPermission(answer);
        // Saved even when the phone blocks notifications: the row then says so, and once they're
        // allowed in the phone's settings, the reminders start without another tap here.
      }
      saveReminderSettings({ ...readReminderSettings(), mensa: value });
    } catch {
      setError(s.couldNotSave);
    } finally {
      setIsBusy(false);
    }
  }

  const isBlocked = settings.mensa && permission === "blocked";

  return (
    <View style={styles.row}>
      <View style={styles.line}>
        <View style={styles.text}>
          <TitleWithInfo
            title={s.mensaReminder}
            tuck
            info={{ title: s.mensaReminder, text: [s.mensaReminderInfo1, s.mensaReminderInfo2] }}
          />
          {isBlocked && <AppText variant="caption">{s.blockedInSettings}</AppText>}
        </View>
        <Toggle value={settings.mensa} onValueChange={handleChange} disabled={isBusy} accessibilityLabel={s.mensaReminder} />
      </View>
      {isBlocked && (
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
  // Same spacing as the other rows in this section (NotificationsRow).
  row: { paddingHorizontal: 16, paddingVertical: 5, alignItems: "flex-start" },
  line: { flexDirection: "row", alignItems: "center", alignSelf: "stretch" },
  text: { flex: 1, paddingRight: 8, paddingVertical: 11, gap: 2 },
  settingsButton: { marginBottom: 11 },
  error: { marginBottom: 11 },
});
