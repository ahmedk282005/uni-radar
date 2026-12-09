import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Divider } from "@/components/ui/Card";
import { TitleWithInfo } from "@/components/ui/InfoButton";
import { Toggle } from "@/components/ui/Toggle";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { IS_WEB, PHONE_OS } from "@/lib/platform";

import { saveAppLockEnabled, useAppLockEnabled } from "./app-lock-settings";
import { authenticate, biometricKind } from "./biometrics";
import { methodName, type BiometricKind } from "./lock-rules";
import { appLockStrings, methodWords } from "./strings";

// Settings → Privacy → "Lock with Face ID" (#241). Off until turned on, for this phone only.
// Brings its own divider, since it renders nothing on phones without Face ID / fingerprint.
// Only shown when the phone has Face ID / fingerprint set up, or when the lock is already on (so it
// can be turned off after removing Face ID from the phone).
export function AppLockRow() {
  const s = useStrings(appLockStrings);
  const common = useStrings(commonStrings);
  const isOn = useAppLockEnabled();
  // null while the phone is being asked.
  const [kind, setKind] = useState<BiometricKind | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    biometricKind()
      .then(setKind)
      .catch(() => setKind("none"));
  }, []);

  if (IS_WEB || kind === null || (kind === "none" && !isOn)) {
    return null;
  }

  const words = methodWords(s, methodName(kind, PHONE_OS));
  const title = s.lockWith(words);

  async function handleChange(value: boolean) {
    setError(null);
    if (!value) {
      // The app is open, so whoever turns it off already got past the lock.
      saveAppLockEnabled(false);
      return;
    }
    // Turning it on checks once: it shows that it works, and that it's the phone's owner.
    setIsBusy(true);
    try {
      const result = await authenticate(s.turnOnPrompt, common.cancel);
      if (result === "unlocked") {
        saveAppLockEnabled(true);
      } else if (result !== "cancelled") {
        setError(result === "too-many-tries" ? s.tooManyTries : s.couldNotTurnOn);
      }
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <>
      <Divider />
      <View style={styles.row}>
        <View style={styles.line}>
          <View style={styles.text}>
            <TitleWithInfo
              title={title}
              tuck
              info={{ title: s.lockInfoTitle, text: [s.lockInfo1(words), s.lockInfo2] }}
            />
            {isOn && kind === "none" && <AppText variant="caption">{s.notSetUp}</AppText>}
          </View>
          <Toggle value={isOn} onValueChange={handleChange} disabled={isBusy} accessibilityLabel={title} />
        </View>
        {error !== null && (
          <AppText variant="caption" tone="danger" style={styles.error}>
            {error}
          </AppText>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  // Same spacing as the other switch rows (MensaReminderRow, NotificationsRow).
  row: { paddingHorizontal: 16, paddingVertical: 5, alignItems: "flex-start" },
  line: { flexDirection: "row", alignItems: "center", alignSelf: "stretch" },
  text: { flex: 1, paddingRight: 8, paddingVertical: 11, gap: 2 },
  error: { marginBottom: 11 },
});
