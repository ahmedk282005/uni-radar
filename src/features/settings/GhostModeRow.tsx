import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { TitleWithInfo } from "@/components/ui/InfoButton";
import { Toggle } from "@/components/ui/Toggle";
import { fetchMyStatus, rememberGhostMode } from "@/features/presence/ghost-mode";
import { settingsStrings } from "./strings";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { setGhostMode } from "./ghost-mode-switch";

type GhostModeRowProps = {
  userId: string;
};

export function GhostModeRow({ userId }: GhostModeRowProps) {
  const { colors } = useTheme();
  const s = useStrings(settingsStrings);
  const common = useStrings(commonStrings);
  // null until loaded.
  const [isOn, setIsOn] = useState<boolean | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setError(null);
    try {
      const hidden = (await fetchMyStatus(userId)) === "hidden";
      // The server decides; the phone's flag follows (it may have changed on another phone).
      rememberGhostMode(hidden);
      setIsOn(hidden);
    } catch (e) {
      setError(e instanceof Error ? e.message : s.couldNotLoadGhostMode);
    }
  }

  useEffect(() => {
    load();
  }, [userId]);

  async function handleChange(value: boolean) {
    setIsSaving(true);
    setError(null);
    try {
      await setGhostMode(userId, value);
      setIsOn(value);
    } catch (e) {
      setError(e instanceof Error ? e.message : s.couldNotChangeGhostMode);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <View style={styles.row}>
      <View style={styles.line}>
        <View style={styles.text}>
          <TitleWithInfo
            title={s.ghostMode}
            tuck
            info={{
              title: s.ghostMode,
              text: [s.ghostModeInfo1, s.ghostModeInfo2],
            }}
          />
        </View>
        {(isOn === null || isSaving) && error === null && <ActivityIndicator style={styles.spinner} color={colors.primary} />}
        <Toggle
          value={isOn ?? false}
          onValueChange={handleChange}
          disabled={isOn === null || isSaving}
          accessibilityLabel={s.ghostMode}
        />
      </View>
      {error !== null && (
        <View style={styles.errorBox}>
          <AppText variant="caption" tone="danger">
            {error}
          </AppText>
          {isOn === null && <Button title={common.retry} variant="plain" onPress={load} />}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Less padding than other rows: the title line brings 11 pt of its own above and below, the
  // room its ⓘ's touch area needs (TitleWithInfo `tuck`).
  row: { paddingHorizontal: 16, paddingVertical: 5 },
  line: { flexDirection: "row", alignItems: "center" },
  text: { flex: 1, paddingRight: 8, paddingVertical: 11 },
  spinner: { marginRight: 8 },
  errorBox: { marginBottom: 11, alignItems: "flex-start" },
});
