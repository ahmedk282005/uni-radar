import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Toggle";
import { useTheme } from "@/theme/ThemeProvider";

import { sharingCaption } from "./arrival-alerts";
import { fetchMySharing, setMySharing } from "./arrival-alerts-api";
import { WhoMayFollowSheet } from "./WhoMayFollowSheet";

type ArrivalSharingRowProps = {
  userId: string;
};

// Settings → Notifications → "Tell friends when I arrive" (#25). Off until turned on: only then
// can friends tap the bell next to your name. Shown on the web too: iPhone automations announce
// arrivals like the app does.
export function ArrivalSharingRow({ userId }: ArrivalSharingRowProps) {
  const { colors } = useTheme();
  const [sharing, setSharing] = useState<{ isAllowed: boolean; followerNames: string[] } | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  const load = useCallback(() => {
    fetchMySharing(userId)
      .then((result) => {
        setSharing(result);
        setError(null);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Couldn't load."));
  }, [userId]);

  useEffect(load, [load]);

  async function handleChange(value: boolean) {
    setIsBusy(true);
    setError(null);
    try {
      await setMySharing(userId, value);
      // Turning it off also removed everyone following you (on the server).
      setSharing({ isAllowed: value, followerNames: value ? (sharing?.followerNames ?? []) : [] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save.");
    } finally {
      setIsBusy(false);
    }
  }

  function closeSheet() {
    setIsSheetOpen(false);
    // Followers may have changed in the sheet.
    load();
  }

  return (
    <View style={styles.row}>
      <View style={styles.line}>
        <View style={styles.text}>
          <AppText variant="bodyStrong">Tell friends when I arrive</AppText>
          {sharing !== null && <AppText variant="caption">{sharingCaption(sharing.isAllowed, sharing.followerNames)}</AppText>}
        </View>
        {(sharing === null || isBusy) && error === null && <ActivityIndicator style={styles.spinner} color={colors.primary} />}
        <Toggle
          value={sharing?.isAllowed ?? false}
          onValueChange={handleChange}
          disabled={sharing === null || isBusy}
          accessibilityLabel="Tell friends when I arrive"
        />
      </View>
      {sharing?.isAllowed === true && (
        <Button title="Choose who may follow you" variant="plain" onPress={() => setIsSheetOpen(true)} />
      )}
      {error !== null && (
        <AppText variant="caption" tone="danger" style={styles.error}>
          {error}
        </AppText>
      )}
      {error !== null && sharing === null && <Button title="Try again" variant="plain" onPress={load} />}
      <WhoMayFollowSheet isOpen={isSheetOpen} onClose={closeSheet} userId={userId} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { padding: 16, alignItems: "flex-start" },
  line: { flexDirection: "row", alignItems: "center", alignSelf: "stretch" },
  text: { flex: 1, paddingRight: 8, gap: 2 },
  spinner: { marginRight: 8 },
  error: { marginTop: 8 },
});
