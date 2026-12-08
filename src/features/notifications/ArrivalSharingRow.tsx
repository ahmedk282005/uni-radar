import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { TitleWithInfo } from "@/components/ui/InfoButton";
import { Toggle } from "@/components/ui/Toggle";
import { useTheme } from "@/theme/ThemeProvider";

import { sharingCaption } from "./arrival-alerts";
import { fetchMySharing, setMySharing } from "./arrival-alerts-api";
import { WhoMayFollowSheet } from "./WhoMayFollowSheet";

const INFO = {
  title: "Tell friends when I arrive",
  text: [
    "Friends in your groups can then tap the bell next to your name on a group's page to get a notification when you arrive at uni. They only learn that you arrived, never where.",
    "“Choose who may follow you” lets you leave single friends out. Turning this off stops it for everyone.",
  ],
};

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

  const caption = sharing === null ? null : sharingCaption(sharing.isAllowed, sharing.followerNames);

  return (
    <View style={styles.row}>
      <View style={styles.line}>
        <View style={styles.text}>
          <TitleWithInfo title="Tell friends when I arrive" tuck info={INFO} />
          {caption !== null && <AppText variant="caption">{caption}</AppText>}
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
  // Less padding than other rows: the title line brings 11 pt of its own above and below, the
  // room its ⓘ's touch area needs (TitleWithInfo `tuck`).
  row: { paddingHorizontal: 16, paddingVertical: 5, alignItems: "flex-start" },
  line: { flexDirection: "row", alignItems: "center", alignSelf: "stretch" },
  text: { flex: 1, paddingRight: 8, paddingVertical: 11, gap: 2 },
  spinner: { marginRight: 8 },
  error: { marginBottom: 11 },
});
