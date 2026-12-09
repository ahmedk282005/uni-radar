import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { TitleWithInfo } from "@/components/ui/InfoButton";
import { Toggle } from "@/components/ui/Toggle";
import { useTheme } from "@/theme/ThemeProvider";

import { isBuildingSharingOn, setBuildingSharing } from "./building-storage";
import { updateBuilding } from "./update-building";

type BuildingSharingRowProps = {
  userId: string;
};

const INFO = {
  title: "Show my building",
  text: [
    "While you're at uni, friends see which campus building you're in, for example “near the Mensa (I)”.",
    "Your phone works it out and only sends the building, never your position. Needs automatic detection.",
    "The campus map then counts you in that building's number, without your name.",
  ],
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
        <TitleWithInfo title="Show my building" tuck info={INFO} />
      </View>
      {isBusy && <ActivityIndicator style={styles.spinner} color={colors.primary} />}
      <Toggle value={isOn} onValueChange={handleChange} disabled={isBusy} accessibilityLabel="Show my building" />
    </View>
  );
}

const styles = StyleSheet.create({
  // Less padding than other rows: the title line brings 11 pt of its own above and below, the
  // room its ⓘ's touch area needs (TitleWithInfo `tuck`).
  row: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 5 },
  text: { flex: 1, paddingRight: 8, paddingVertical: 11 },
  spinner: { marginRight: 8 },
});
