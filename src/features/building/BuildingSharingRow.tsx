import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Toggle } from "@/components/ui/Toggle";
import { useTheme } from "@/theme/ThemeProvider";

import { isBuildingSharingOn, setBuildingSharing } from "./building-storage";
import { updateBuilding } from "./update-building";

type BuildingSharingRowProps = {
  userId: string;
};

// "Show my building" in Settings, under automatic detection. Off until turned on (opt-in).
export function BuildingSharingRow({ userId }: BuildingSharingRowProps) {
  const { colors } = useTheme();
  const [isOn, setIsOn] = useState(() => isBuildingSharingOn(userId));
  const [isBusy, setIsBusy] = useState(false);

  async function handleChange(value: boolean) {
    setBuildingSharing(userId, value);
    setIsOn(value);
    setIsBusy(true);
    // Turning it on shares the building at once (when on campus); turning it off removes it.
    // Never throws; anything not saved is retried with the next detection check.
    await updateBuilding();
    setIsBusy(false);
  }

  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <AppText variant="bodyStrong">Show my building</AppText>
        <AppText variant="caption">
          {isOn
            ? "On. While you're at uni, friends see the building you're in, e.g. \"near the Mensa (I)\". Worked out on your phone; only the building is sent."
            : "Let friends see which campus building you're in. Needs automatic detection. Your position never leaves your phone."}
        </AppText>
      </View>
      {isBusy && <ActivityIndicator style={styles.spinner} color={colors.primary} />}
      <Toggle value={isOn} onValueChange={handleChange} disabled={isBusy} accessibilityLabel="Show my building" />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", padding: 16 },
  text: { flex: 1, paddingRight: 8, gap: 2 },
  spinner: { marginRight: 8 },
});
