import { useEffect, useState, type ReactNode } from "react";
import { Linking, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Toggle } from "@/components/ui/Toggle";
import { useStrings } from "@/lib/i18n/strings";

import { HAPPY_HOUR_PLACES, type HappyHourPlace } from "./happy-hour";
import type { ReminderSettings } from "./reminder-plan";
import { readReminderSettings, saveReminderSettings, useReminderSettings } from "./reminder-settings";
import { askReminderPermission, reminderPermission, REMINDERS_SUPPORTED, type ReminderPermission } from "./reminders";
import { reminderStrings } from "./strings";

// Settings → Notifications → "Happy hour reminder" (#220). Off until turned on, for this phone
// only. (The "Mensa at 11:00" row, #219, was removed in #297.) Turning it on asks for
// notification permission if the phone hasn't given it yet; the reminders themselves are set by
// useReminderUpkeep, which reacts to the saved switch. The web version can't schedule notifications, so it doesn't show the row.

export function HappyHourRow() {
  const s = useStrings(reminderStrings);
  const settings = useReminderSettings();
  const isOn = settings.happyHour.length > 0;

  // Taking away the last place turns the reminder off, the same as the switch.
  function togglePlace(place: HappyHourPlace) {
    const current = readReminderSettings().happyHour;
    const next = current.includes(place) ? current.filter((p) => p !== place) : [...current, place];
    saveReminderSettings({ ...readReminderSettings(), happyHour: HAPPY_HOUR_PLACES.filter((p) => next.includes(p)) });
  }

  return (
    <ReminderRow
      title={s.happyHour}
      isOn={isOn}
      // Both places when turned on: one tap gets the whole feature; chips narrow it down.
      change={(value) => ({ happyHour: value ? [...HAPPY_HOUR_PLACES] : [] })}
    >
      {isOn && (
        <View style={styles.chips}>
          {HAPPY_HOUR_PLACES.map((place) => (
            <Chip
              key={place}
              label={s.placeName(place)}
              isSelected={settings.happyHour.includes(place)}
              onPress={() => togglePlace(place)}
            />
          ))}
        </View>
      )}
    </ReminderRow>
  );
}

type ReminderRowProps = {
  title: string;
  isOn: boolean;
  // What the switch changes in the saved settings.
  change: (value: boolean) => Partial<ReminderSettings>;
  children?: ReactNode;
};

function ReminderRow({ title, isOn, change, children }: ReminderRowProps) {
  const s = useStrings(reminderStrings);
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
        setPermission(await askReminderPermission());
      }
      // Saved even when the phone blocks notifications: the row then says so, and once they're
      // allowed in the phone's settings, the reminders start without another tap here.
      saveReminderSettings({ ...readReminderSettings(), ...change(value) });
    } catch {
      setError(s.couldNotSave);
    } finally {
      setIsBusy(false);
    }
  }

  const isBlocked = isOn && permission === "blocked";

  return (
    <View style={styles.row}>
      <View style={styles.line}>
        <View style={styles.text}>
          <AppText variant="bodyStrong">{title}</AppText>
          {isBlocked && <AppText variant="caption">{s.blockedInSettings}</AppText>}
        </View>
        <Toggle value={isOn} onValueChange={handleChange} disabled={isBusy} accessibilityLabel={title} />
      </View>
      {children}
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
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 11 },
  settingsButton: { marginBottom: 11 },
  error: { marginBottom: 11 },
});
